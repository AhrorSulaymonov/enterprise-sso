import { Entity, Column, ManyToOne, ManyToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from './base.entity';
import { System } from './system.entity';
import { User } from './user.entity';

@Entity('roles')
export class Role extends BaseEntity {
  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column()
  systemId: string;

  @ManyToOne(() => System, (system) => system.roles, {
    eager: true,
  })
  @JoinColumn({ name: 'systemId' })
  system: System;

  @Column('jsonb')
  permissions: Record<string, string[]>;

  @Column({ default: true })
  isActive: boolean;

  @ManyToMany(() => User, (user) => user.roles)
  users: User[];
}
