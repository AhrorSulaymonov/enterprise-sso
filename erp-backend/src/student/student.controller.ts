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
} from '@nestjs/common';
import { PermissionsGuard, Permissions } from '../guards/permissions.guard';
import { StudentService } from './student.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import type { AuthRequest } from '../middleware/auth.middleware';

@UseGuards(PermissionsGuard)
@Controller('student')
export class StudentController {
  constructor(private readonly studentService: StudentService) {}

  @Get()
  @Permissions('get')
  findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
  ) {
    return this.studentService.findAll({
      page: parseInt(page),
      limit: parseInt(limit),
      search,
    });
  }

  @Get('my-profile')
  @Permissions('get')
  getMyProfile(@Req() req: AuthRequest) {
    return this.studentService.findByUserId(req.user!.id);
  }

  @Get(':id')
  @Permissions('get')
  findOne(@Param('id') id: string) {
    return this.studentService.findOne(id);
  }

  @Post()
  @Permissions('create')
  create(@Body() createStudentDto: CreateStudentDto) {
    return this.studentService.create(createStudentDto);
  }

  @Patch(':id')
  @Permissions('update')
  update(@Param('id') id: string, @Body() updateStudentDto: UpdateStudentDto) {
    return this.studentService.update(id, updateStudentDto);
  }

  @Delete(':id')
  @Permissions('delete')
  remove(@Param('id') id: string) {
    return this.studentService.remove(id);
  }
}
