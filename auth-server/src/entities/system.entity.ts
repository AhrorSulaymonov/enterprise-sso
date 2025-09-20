import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from './base.entity';
import { Role } from './role.entity';

@Entity('systems')
export class System extends BaseEntity {
  @Column({ unique: true })
  code: string; // 'erp', 'crm', 'hrm'

  @Column()
  name: string; // 'Enterprise Resource Planning'

  @Column({ nullable: true })
  description: string;

  @Column()
  url: string; // 'http://localhost:5001'

  @Column({ nullable: true })
  icon: string; // '📊'

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => Role, (role) => role.system)
  roles: Role[];
}
