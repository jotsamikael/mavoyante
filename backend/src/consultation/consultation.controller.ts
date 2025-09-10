import { Controller, Get, Post, Body, Param, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { ConsultationService } from './consultation.service';
import { CreateConsultationDto } from './dto/create-consultation.dto';
import { SendMessageDto } from 'src/message/dto/send-message.dto';
import { MessageSender } from 'src/message/entities/message.entity';
import { CurrentUser } from 'src/auth/decorators/current-user.decorattor';
import { UserEntity, UserRole } from 'src/user/user.entity';
import { CreateTestConsultationDto } from './dto/create-test-consultation.dto';
import { SendTestMessageDto } from './dto/send-test-message.dto';
import { Roles } from 'src/auth/decorators/role.decorators';
import { RolesGuard } from 'src/auth/guards/roles-guard';

@ApiTags('Consultations')
@UseGuards(JwtAuthGuard)
@Controller('consultations')
export class ConsultationController {
  constructor(private readonly consultationService: ConsultationService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new consultation' })
  @ApiResponse({ status: 201, description: 'Consultation created successfully' })
  async createConsultation(
    @Request() req: any,
    @Body() createDto: CreateConsultationDto
  ) {
    return await this.consultationService.createConsultation(req.user.id, createDto);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Start a pending consultation' })
  @ApiResponse({ status: 200, description: 'Consultation started successfully' })
  async startConsultation(
    @Request() req: any,
    @Param('id', ParseIntPipe) consultationId: number
  ) {
    return await this.consultationService.startConsultation(consultationId, req.user.id);
  }

  @Post(':id/messages')
  @ApiOperation({ summary: 'Send a message in consultation' })
  @ApiResponse({ status: 201, description: 'Message sent successfully' })
  async sendMessage(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseIntPipe) consultationId: number,
    @Body() sendDto: SendMessageDto
  ) {

    const senderType = user.role.code === 'PSYCHIC' ? MessageSender.PSYCHIC : MessageSender.USER; 
    return await this.consultationService.sendMessage(
      consultationId, 
      senderType, 
      sendDto
    );
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Get consultation messages' })
  @ApiResponse({ status: 200, description: 'Messages retrieved successfully' })
  async getMessages(
    @CurrentUser() user: UserEntity,
    @Param('id', ParseIntPipe) consultationId: number
  ) {
    return await this.consultationService.getConsultationMessages(consultationId);
  }

  @Get('my-consultations')
  @ApiOperation({ summary: 'Get user\'s consultations' })
  @ApiResponse({ status: 200, description: 'Consultations retrieved successfully' })
  async getUserConsultations(@Request() req: any) {
    if (req.user.role === 'OPERATOR') {
      return await this.consultationService.getPsychicConsultations(req.user.id);
    }
    return await this.consultationService.getUserConsultations(req.user.id);
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Complete a consultation' })
  @ApiResponse({ status: 200, description: 'Consultation completed successfully' })
  async completeConsultation(
    @Request() req: any,
    @Param('id', ParseIntPipe) consultationId: number
  ) {
    return await this.consultationService.completeConsultation(consultationId, req.user.id);
  }

  @Post('test-consultation')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.PSYCHIC || UserRole.USER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Create a test consultation and send a test message' })
  @ApiResponse({ status: 201, description: 'Test consultation and message created successfully' })
  async createTestConsultationAndMessage(
    @Body() body: CreateTestConsultationDto
  ) {
    return await this.consultationService.createTestConsultationAndMessage(
      body.userId,
      body.psychicId,
      body.testMessage
    );
  }


  @Post('test-message/:consultationId')
  @UseGuards(JwtAuthGuard)
  @Roles(UserRole.PSYCHIC || UserRole.USER)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Send a test message to a consultation' })
  @ApiResponse({ status: 201, description: 'Test message sent successfully' })
  @ApiBody({ type: SendTestMessageDto })
  async sendTestMessage(
    @Param('consultationId', ParseIntPipe) consultationId: number,
    @CurrentUser() user: UserEntity,
    @Body() body: SendTestMessageDto
  ) {
    return await this.consultationService.sendTestMessage(
      consultationId,
      user.role.code === 'PSYCHIC' ? MessageSender.PSYCHIC : MessageSender.USER,
      body.content || 'This is a test message'
    );
  }

 

  @Get('messages/:consultationId')
  @ApiOperation({ summary: 'Get messages for a consultation' })
  @ApiResponse({ status: 200, description: 'Messages retrieved successfully' })
  async getConsultationMessages(
    @Param('consultationId', ParseIntPipe) consultationId: number
  ) {
    return await this.consultationService.getConsultationMessages(consultationId);
  }
}