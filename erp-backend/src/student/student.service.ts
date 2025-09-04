import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Student } from '../entities/student.entity';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';

@Injectable()
export class StudentService {
  constructor(
    @InjectRepository(Student)
    private studentRepository: Repository<Student>,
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

  async create(createStudentDto: CreateStudentDto) {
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

    return this.studentRepository.save(student);
  }

  async update(id: string, updateStudentDto: UpdateStudentDto) {
    const student = await this.findOne(id);

    Object.assign(student, updateStudentDto);

    return this.studentRepository.save(student);
  }

  async remove(id: string) {
    const student = await this.findOne(id);

    await this.studentRepository.update(id, { status: 'inactive' });

    return { message: 'Student deactivated successfully' };
  }

  private async generateStudentId(): Promise<string> {
    const lastStudent = await this.studentRepository.findOne({
      order: { createdAt: 'DESC' },
    });

    if (!lastStudent) {
      return 'STU001';
    }

    const lastNumber = parseInt(lastStudent.studentId.replace('STU', ''));
    const nextNumber = lastNumber + 1;
    return `STU${nextNumber.toString().padStart(3, '0')}`;
  }
}
