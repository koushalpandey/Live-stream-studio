import {
    Controller,
    Post,
    Get,
    Delete,
    Query,
    Req,
    Res,
    UseGuards,
    BadRequestException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { YoutubeService } from "./youtube.service.js";
import { JwtAuthGuard } from "../users/jwt-auth.guard.js";



@Controller('auth/youtube')
export class YoutubeController {
    constructor(
        private readonly youtubService: YoutubeService
    ) { }


    @Get('yt')
    Youtube() {
        return {
            message: "this is youtube controller"
        }

    }

    @Post('connect')
    @UseGuards(JwtAuthGuard)
    async connect(@Req() req: Request) {
        const userId = (req as any).user.userId

        const result =
            await this.youtubService.createConnectionUrl(userId)

        return {
            success: true,
            message: 'YouTube authorization URL generated',
            data: result,
        }

    }

}
