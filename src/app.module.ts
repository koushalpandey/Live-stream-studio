import { Module } from '@nestjs/common';
import { UsersModule } from './users/users.module.js';
import { AppController } from './app.controller.js'
import { ConfigModule } from '@nestjs/config';



@Module({
  imports: [ConfigModule.forRoot({
    isGlobal: true,
  }),
    UsersModule,

  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule { }
