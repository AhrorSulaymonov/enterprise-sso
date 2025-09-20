import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseGuards,
  Query,
  Req,
  Logger,
} from '@nestjs/common';
import { PermissionsGuard, Permissions } from '../guards/permissions.guard';
import { StudentService } from './student.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import type { AuthRequest } from '../middleware/auth.middleware';

@UseGuards(PermissionsGuard)
@Controller('student')
export class StudentController {
  private readonly logger = new Logger(StudentController.name);

  constructor(private readonly studentService: StudentService) {}

  @Get()
  @Permissions('student', 'get')
  async findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    this.logger.log(`Fetching students - page: ${page}, limit: ${limit}`);
    return this.studentService.findAll({
      page: parseInt(page),
      limit: parseInt(limit),
      search,
    });
  }

  @Get('my-profile')
  @Permissions('student', 'get')
  async getMyProfile(@Req() req: AuthRequest) {
    this.logger.log(`User ${req.user?.username} fetching their profile`);
    return this.studentService.findByUserId(req.user!.id);
  }

  @Get(':id')
  @Permissions('student', 'get')
  async findOne(@Param('id') id: string) {
    return this.studentService.findOne(id);
  }

  @Post()
  @Permissions('student', 'create')
  async create(
    @Body() createStudentDto: CreateStudentDto,
    @Req() req: AuthRequest,
  ) {
    // Set audit fields
    const studentData = {
      ...createStudentDto,
      createdBy: req.user!.id,
      updatedBy: req.user!.id,
    };

    this.logger.log(`User ${req.user?.username} creating new student`);
    return this.studentService.create(studentData);
  }

  @Patch(':id')
  @Permissions('student', 'update')
  async update(
    @Param('id') id: string,
    @Body() updateStudentDto: UpdateStudentDto,
    @Req() req: AuthRequest,
  ) {
    // Set audit field
    const studentData = {
      ...updateStudentDto,
      updatedBy: req.user!.id,
    };

    this.logger.log(`User ${req.user?.username} updating student ${id}`);
    return this.studentService.update(id, studentData);
  }

  @Delete(':id')
  @Permissions('student', 'delete')
  async remove(@Param('id') id: string, @Req() req: AuthRequest) {
    this.logger.log(`User ${req.user?.username} deleting student ${id}`);
    return this.studentService.remove(id, req.user!.id);
  }
}
