import { Module } from '@nestjs/common';
import { UsersModule } from './modules/users/users.module.js';
import { AppController } from './app.controller.js'
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module.js';
import { youtubeModule } from './modules/youtube/youtube.module.js';



@Module({
  imports: [ConfigModule.forRoot({
    isGlobal: true,
    envFilePath: '.env',
  }),
    UsersModule,
    PrismaModule,
    youtubeModule

  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule { }
