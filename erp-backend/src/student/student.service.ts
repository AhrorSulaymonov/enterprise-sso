import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Student } from '../entities/student.entity';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';

@Injectable()
export class StudentService {
  private readonly logger = new Logger(StudentService.name);

  constructor(
    @InjectRepository(Student)
    private studentRepository: Repository<Student>,
    private dataSource: DataSource,
  ) {}

  async findAll(options: { page: number; limit: number; search?: string }) {
    const { page, limit, search } = options;
    const skip = (page - 1) * limit;

    const queryBuilder = this.studentRepository.createQueryBuilder('student');

    if (search) {
      queryBuilder.where(
        '(student.firstName ILIKE :search OR student.lastName ILIKE :search OR student.studentId ILIKE :search OR student.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const [students, total] = await queryBuilder
      .orderBy('student.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data: students,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const student = await this.studentRepository.findOne({
      where: { id },
    });

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    return student;
  }

  async findByUserId(userId: string) {
    const student = await this.studentRepository.findOne({
      where: { userId },
    });

    if (!student) {
      throw new NotFoundException('Student profile not found');
    }

    return student;
  }

  async create(
    createStudentDto: CreateStudentDto & {
      createdBy: string;
      updatedBy: string;
    },
  ) {
    const { studentId, email } = createStudentDto;

    // Generate student ID if not provided
    const finalStudentId = studentId || (await this.generateStudentId());

    // Check for duplicates
    const existing = await this.studentRepository.findOne({
      where: [{ studentId: finalStudentId }, { email }],
    });

    if (existing) {
      throw new ConflictException('Student ID or email already exists');
    }

    const student = this.studentRepository.create({
      ...createStudentDto,
      studentId: finalStudentId,
    });

    const savedStudent = await this.studentRepository.save(student);
    this.logger.log(`Created student with ID: ${savedStudent.studentId}`);

    return savedStudent;
  }

  async update(
    id: string,
    updateStudentDto: UpdateStudentDto & { updatedBy: string },
  ) {
    const student = await this.findOne(id);

    Object.assign(student, updateStudentDto);

    const updatedStudent = await this.studentRepository.save(student);
    this.logger.log(`Updated student: ${id}`);

    return updatedStudent;
  }

  async remove(id: string, deletedBy: string) {
    const student = await this.findOne(id);

    // Soft delete
    await this.studentRepository.update(id, {
      status: 'inactive',
      deletedBy,
      deletedAt: new Date(),
    });

    this.logger.log(`Soft deleted student: ${id}`);

    return { message: 'Student deactivated successfully' };
  }

  private async generateStudentId(): Promise<string> {
    // Use transaction to prevent race condition
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const lastStudent = await queryRunner.manager.findOne(Student, {
        order: { createdAt: 'DESC' },
        lock: { mode: 'pessimistic_write' },
      });

      let nextId: string;
      if (!lastStudent) {
        nextId = 'STU001';
      } else {
        const lastNumber = parseInt(lastStudent.studentId.replace('STU', ''));
        const nextNumber = lastNumber + 1;
        nextId = `STU${nextNumber.toString().padStart(3, '0')}`;
      }

      await queryRunner.commitTransaction();
      return nextId;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
