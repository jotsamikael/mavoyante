import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from 'src/baseEntity/base.entity';
import { EmailVerificationEntity } from 'src/email-verification/email-verification.entity';
import { UserRoleEntity } from 'src/role/userRole.entity';
import { UploadedFileEntity } from 'src/uploaded-file/uploaded-file.entity';
import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
} from 'typeorm';

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
  OPERATOR = 'OPERATOR',
  PSYCHIC = 'PSYCHIC',
}

/*
 *jotsamikael
 *Represents a platform user (either sender or traveler).
 *Stores identity, contact info, and role, and is linked to all activity such as announcements, travels, reviews, and transactions.
 */
@Entity()
export class UserEntity extends BaseEntity {
  @Column({ unique: true })
  email: string;

  @Column({ unique: true })
  phone: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column()
  username: string;

  @Column({ nullable: true })
  profilePictureUrl: string;

  @Column()
  password: string; //hash password

  @Column()
  roleId: number;

  @ManyToOne(() => UserRoleEntity, (userRoleEntity) => userRoleEntity.users)
  role: UserRoleEntity;


  @Column({ default: false })
  isEmailVerified: boolean;


   

  @OneToMany(() => EmailVerificationEntity, (emailVerification) => emailVerification.user)
  emailVerification: EmailVerificationEntity[];

  @OneToMany(() => UploadedFileEntity, (file) => file.user)
  files: UploadedFileEntity[];




}
