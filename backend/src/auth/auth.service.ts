import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';
import { UserEventsService } from 'src/events/user-events.service';
import { UserRoleEntity } from 'src/role/userRole.entity';
import { UserEntity } from 'src/user/user.entity';
import { UserService } from 'src/user/user.service';
import { RoleService } from 'src/role/role.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { EmailService } from 'src/email/email.service';
import { VerifyEmailDto } from './dto/verifyEmail.dto';
import { EmailTemplatesService } from 'src/email/email-templates.service';
import { EmailVerificationService } from 'src/email-verification/email-verification.service';
import { WalletService } from 'src/wallet/wallet.service';

@Injectable()
export class AuthService {
  
 
  private userListCacheKeys: Set<string> = new Set();

  constructor(
    @InjectRepository(UserEntity)
    private usersRepository: Repository<UserEntity>,
    private jwtService: JwtService,
    private walletService: WalletService,
    private readonly userEventService: UserEventsService,
    private readonly roleService: RoleService,
    private userService: UserService,
    private emailVerificationService: EmailVerificationService,
    private emailService: EmailService,
    private emailTemplatesService: EmailTemplatesService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {
    //bcrypt.hash('123456789',10).then(console.log) //this function allows you to generate the password for a user
  }

  async register(registerDto: RegisterDto) {
    //get the role of the role with code USER
    const userRole = await this.roleService.getUserRoleIdByCode('USER'); // secure default

    // Check for existing user by email or phone, including soft-deleted
    const existingEmailUser = await this.userService.findByField(
      'email',
      registerDto.email,
      true,
    );
    const existingPhoneUser = await this.userService.findByField(
      'phone',
      registerDto.phoneNumber,
      true,
    );

    // Check for soft-deleted email match → restore
    if (existingEmailUser?.deletedAt) {
      await this.userService.restoreUserAccount(existingEmailUser.id);
      // Optionally reset password, send welcome-back email, etc.
      return {
        user: existingEmailUser,
        message: 'Welcome back! Your account has been restored.',
      };
    }

    // Check for soft-deleted phone match → restore
    if (existingPhoneUser?.deletedAt) {
      await this.userService.restoreUserAccount(existingPhoneUser.id);
      return {
        user: existingPhoneUser,
        message: 'Welcome back! Your account has been restored.',
      };
    }

    // If either already exists and is NOT deleted → reject registration
    if (existingEmailUser || existingPhoneUser) {
      throw new ConflictException(
        'Email or phone number is already in use. Please try a different one.',
      );
    }

    const hashedPassword = await this.hashPassword(registerDto.password);
    const newlyCreatedUser = this.usersRepository.create({
      email: registerDto.email,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      phone: registerDto.phoneNumber,
      password: hashedPassword,
      roleId: userRole?.id,
      isEmailVerified: false,
    
    });

    const saveUser = await this.usersRepository.save(newlyCreatedUser);

    // Generate verification codes
    const emailVerificationCode = this.generate6DigitCode();

    // Record verification codes
    await this.emailVerificationService.recordEmailVerification(saveUser, emailVerificationCode.toString());

    // Send verification emails and SMS
    await this.sendEmailVerification(saveUser, emailVerificationCode.toString());

    const { password, ...result } = saveUser;
    //this.userEventService.emitUserRegistered(saveUser);

    return {
      user: result,
      message: 'Registration successful. Please verify your email and phone number to continue.',
    };
  }

  async verifyEmail(verifyEmailDto: VerifyEmailDto) {
    const user = await this.userService.findByField('email', verifyEmailDto.email);
    
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const latestVerification = await this.emailVerificationService.getLatestValidEmailVerificationCode(user);
    
    if (!latestVerification) {
      throw new BadRequestException('No valid email verification code found');
    }

    if (latestVerification.code !== verifyEmailDto.verificationCode) {
      throw new BadRequestException('Invalid email verification code');
    }

    // Mark email as verified
    user.isEmailVerified = true;
    await this.userService.save(user);

    // Mark verification code as used
    await this.emailVerificationService.setValidatedDate(latestVerification);

    // Create wallet for the user with welcome bonus
    await this.createWalletWithWelcomeBonus(user);

    // Send welcome email
    await this.emailService.sendWelcomeEmail(user.email, user.firstName);

    //emit email verified event
    //this.userEventService.emitEmailVerified(user, verifyEmailDto.email);

    return {
      message: 'Email verified successfully. Welcome bonus added to your wallet!',
    };
  }

  /**
   * Create wallet for user with automatic welcome bonus
   */
  private async createWalletWithWelcomeBonus(user: UserEntity): Promise<void> {
    try {
      // Check if wallet already exists
      const existingWallet = await this.walletService.getWalletByUserId(user.id);
      if (existingWallet) {
        console.log(`🟡 Wallet already exists for user ${user.id}`);
        return;
      }
    } catch (error) {
      // Wallet doesn't exist, proceed with creation
      console.log(`🟢 Creating new wallet for user ${user.id}`);
    }

    // Create wallet with welcome bonus
    const welcomeBonusAmount = 50; // Default welcome bonus
    
    await this.walletService.createWallet({
      userId: user.id,
      initialBalance: welcomeBonusAmount,
      adminNotes: 'Auto-created wallet with welcome bonus for verified user'
    }, user);

    console.log(`🟢 Wallet created with ${welcomeBonusAmount} coins welcome bonus for user ${user.id}`);
  }

 


  async login(loginDto: LoginDto) {
    const user = await this.usersRepository.findOne({
      where: { email: loginDto.email },
      relations: ['role'],
    });
   console.log(user);
    if (
      !user)
     {
      throw new UnauthorizedException(
        'Invalid credentials or account not exists',
      );
    }
    //check password
    const isPasswordValid = await this.verifyPassword(loginDto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials or account not exists');
    }

    //generate
    const tokens = this.generateToken(user);
    const { password, ...result } = user;
    return {
      user: result,
      ...tokens,
    };
  }

  generateToken(user: UserEntity) {
    return {
      access_token: this.generateAccessToken(user),
      refresh_token: this.generateRefreshToken(user),
    };
  }

  generateAccessToken(user: UserEntity): string {
    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role.code,
      type: 'access' // Add token type for clarity
    };
    return this.jwtService.sign(payload, {
      secret: 'jwt_secret',
      expiresIn: '1440m',//1 day
    });
  }

  // Find current user by ID
  async getUserById(userId: number) {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: ['role'],
    });
    if (!user) {
      throw new UnauthorizedException('User not found!');
    }
    const { password, ...result } = user;
    return result;
  }

  async refreshToken(refreshToken: string) {
    try {
      // Verify the refresh token
      const payload = this.jwtService.verify(refreshToken, {
        secret: 'refresh_secret',
      });

      // Check if it's actually a refresh token
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      // Get user with role
      const user = await this.usersRepository.findOne({
        where: { id: payload.sub },
        relations: ['role'],
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Generate new access token
      const newAccessToken = this.generateAccessToken(user);
      
      return { 
        accessToken: newAccessToken,
        message: 'Token refreshed successfully'
      };
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new UnauthorizedException('Refresh token expired');
      }
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  generateRefreshToken(user: UserEntity): string {
    const payload = {
      email: user.email,
      sub: user.id,
      type: 'refresh' // Add token type for clarity
    };
    return this.jwtService.sign(payload, {
      secret: 'refresh_secret', // Use different secret
      expiresIn: '7d',
    });
  }
  private async verifyPassword(
    plainPassword: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  private generate5DigitCode(): number {
    return Math.floor(10000 + Math.random() * 90000);
  }

  private async sendEmailVerification(user: UserEntity, code: string) {
    const emailTemplate = this.emailTemplatesService.getEmailVerificationTemplate(user.firstName, code);
    await this.emailService.sendEmail({
      to: user.email,
      subject: 'Email Verification - GoHappyGo',
      html: emailTemplate
    });
  }

  

  private generate6DigitCode(): number {
    return Math.floor(100000 + Math.random() * 900000);
  }


}
