import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordResetToken } from './entities/password-reset-token.entity';

@Module({
  imports: [UsersModule, TypeOrmModule.forFeature([PasswordResetToken])],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
