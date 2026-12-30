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
import { error } from 'node:console';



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

    @Get('callback')
    async callback(
        @Query('code') code: string,
        @Query('state') state: string,
        @Query('error') error: string,
        @Res() res: Response,

    ) {
        try {
            if (error) {
                await this.youtubService.handleAuthorizationDenied(
                    state,
                );
                return res.status(400).send(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>YouTube Authorization</title>
              <meta name="viewport" content="width=device-width, initial-scale=1">
            </head>
            <body style="font-family:Arial;text-align:center;padding:50px">
              <h2>YouTube authorization cancelled</h2>
              <p>You can return to your app and try again.</p>
            </body>
          </html>
        `);
            }
            const result =
                await this.youtubService.handleCallback(
                    code,
                    state,
                );

            const safeName = String(
                result.channelName ?? 'YouTube Channel',
            ).replace(/[&<>"']/g, (char) => {
                const entities: Record<string, string> = {
                    '&': '&amp;',
                    '<': '&lt;',
                    '>': '&gt;',
                    '"': '&quot;',
                    "'": '&#39;',
                };

                return entities[char];
            });
            return res.status(200).send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>YouTube Connected</title>
            <meta name="viewport" content="width=device-width, initial-scale=1">
          </head>
          <body style="font-family:Arial;text-align:center;padding:50px">
            <h2>YouTube Connected Successfully!</h2>
            <p>${safeName}</p>
            <p>You can now return to your streaming app.</p>
          </body>
        </html>
      `);


        } catch (error) {
            return res.status(400).send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>YouTube Connection Failed</title>
            <meta name="viewport" content="width=device-width, initial-scale=1">
          </head>
          <body style="font-family:Arial;text-align:center;padding:50px">
            <h2>YouTube Connection Failed</h2>
            <p>Please return to your app and try again.</p>
          </body>
        </html>
      `);

        }



    }

}
