import { Module } from '@nestjs/common';
import { UsersModule } from './users/users.module.js';
import { AppController } from './app.controller.js'
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module.js';


@Module({
  imports: [ConfigModule.forRoot({
    isGlobal: true,
  }),
    UsersModule,
    AuthModule
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule { }
