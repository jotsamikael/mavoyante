// backend/src/consultation/consultation.controller.ts
import { Controller, Get, Post, Body, Param, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { ConsultationService } from './consultation.service';
import { CreateConsultationDto } from './dto/create-consultation.dto';
import { SendMessageDto } from 'src/message/dto/send-message.dto';
import { MessageSender } from 'src/message/entities/message.entity';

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
    @Request() req: any,
    @Param('id', ParseIntPipe) consultationId: number,
    @Body() sendDto: SendMessageDto
  ) {
    const senderType = req.user.role === 'OPERATOR' ? MessageSender.PSYCHIC : MessageSender.USER;
    return await this.consultationService.sendMessage(
      consultationId, 
      req.user.id, 
      senderType, 
      sendDto
    );
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Get consultation messages' })
  @ApiResponse({ status: 200, description: 'Messages retrieved successfully' })
  async getMessages(
    @Request() req: any,
    @Param('id', ParseIntPipe) consultationId: number
  ) {
    return await this.consultationService.getConsultationMessages(consultationId, req.user.id);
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
}