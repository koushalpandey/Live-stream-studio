import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { TokenService } from './token.service.js';
import { SessionService } from './session.service.js';
import { JwtStrategy } from './jwt.strategy.js';

@Module({
  imports: [
    JwtModule.register({}),
    PassportModule,
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    TokenService,
    SessionService,
    JwtStrategy,
  ],
  exports: [UsersService],
})
export class UsersModule { }