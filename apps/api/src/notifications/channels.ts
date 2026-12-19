import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface SmsMessage {
  to: string;
  text: string;
}

export interface EmailProvider {
  readonly name: string;
  send(msg: EmailMessage): Promise<void>;
}

export interface SmsProvider {
  readonly name: string;
  send(msg: SmsMessage): Promise<void>;
}

export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');
export const SMS_PROVIDER = Symbol('SMS_PROVIDER');

/** Dev/staging driver: structured log instead of real delivery. */
@Injectable()
export class ConsoleEmailProvider implements EmailProvider {
  readonly name = 'console';
  private readonly logger = new Logger('Email');

  async send(msg: EmailMessage): Promise<void> {
    this.logger.log(`[dev-email] to=${msg.to} subject=${msg.subject}`);
  }
}

/** Production SMTP adapter — selected when SMTP_HOST is configured. */
@Injectable()
export class SmtpEmailProvider implements EmailProvider {
  readonly name = 'smtp';
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: config.getOrThrow<string>('SMTP_HOST'),
      port: Number(config.get('SMTP_PORT', '587')),
      secure: config.get('SMTP_SECURE', 'false') === 'true',
      auth: config.get('SMTP_USER')
        ? { user: config.get<string>('SMTP_USER'), pass: config.get<string>('SMTP_PASS') }
        : undefined,
    });
    this.from = config.get('SMTP_FROM', 'JOB1838 <no-reply@job1838.ir>');
  }

  async send(msg: EmailMessage): Promise<void> {
    await this.transporter.sendMail({ from: this.from, ...msg });
  }
}

/** Dev/staging SMS driver. */
@Injectable()
export class ConsoleSmsProvider implements SmsProvider {
  readonly name = 'console';
  private readonly logger = new Logger('SMS');

  async send(msg: SmsMessage): Promise<void> {
    this.logger.log(`[dev-sms] to=${msg.to} text=${msg.text.slice(0, 60)}`);
  }
}

/** Kavenegar REST adapter (Iran) — selected when KAVENEGAR_API_KEY is configured. */
@Injectable()
export class KavenegarSmsProvider implements SmsProvider {
  readonly name = 'kavenegar';

  constructor(private readonly config: ConfigService) {}

  async send(msg: SmsMessage): Promise<void> {
    const key = this.config.getOrThrow<string>('KAVENEGAR_API_KEY');
    const body = new URLSearchParams({
      receptor: msg.to,
      sender: this.config.get('KAVENEGAR_SENDER', ''),
      message: msg.text,
    });
    const res = await fetch(`https://api.kavenegar.com/v1/${key}/sms/send.json`, {
      method: 'POST',
      body,
    });
    if (!res.ok) throw new Error(`Kavenegar HTTP ${res.status}`);
  }
}