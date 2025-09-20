import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from './base.entity';

@Entity('sessions')
export class Session extends BaseEntity {
  @Column()
  userId: string;

  @Column()
  @Index()
  sessionId: string;

  @Column('text')
  refreshToken: string;

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @Column({ type: 'timestamp' })
  expiresAt: Date;

  @Column({ default: true })
  isActive: boolean;
}
