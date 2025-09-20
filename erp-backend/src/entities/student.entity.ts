import { Entity, Column } from 'typeorm';
import { BaseEntity } from './base.entity';

@Entity('students')
export class Student extends BaseEntity {
  @Column()
  userId: string;

  @Column({ unique: true })
  studentId: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column()
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column()
  dateOfBirth: Date;

  @Column()
  enrollmentDate: Date;

  @Column({ nullable: true })
  graduationDate: Date;

  @Column({ default: 'active' })
  status: string;

  @Column('decimal', { precision: 3, scale: 2, default: 0 })
  gpa: number;

  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}
