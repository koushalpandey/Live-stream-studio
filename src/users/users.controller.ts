import {
    Controller,
    Get,
    Post,
    Body,
    UseGuards,
    Req,
} from '@nestjs/common';

import { UsersService } from './users.service.js';
import { GoogleTokenDto } from './dto/create.user.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@Controller('users')
export class UsersController {
    constructor(
        private readonly usersService: UsersService,
    ) { }

    @Get('dummy')
    get() {
        return 'this is streamly server';
    }
    @Get()
    getUser() {
        return this.usersService.getUsers();
    }

    @Post('login')
    createUser(@Body() token: GoogleTokenDto) {
        return this.usersService.createUserService(token);
    }

    @Post('refresh')
    refreshToken(@Body() body: RefreshTokenDto) {
        return this.usersService.refreshUserSession(
            body.refreshToken,
        );
    }

    @UseGuards(JwtAuthGuard)
    @Post('logout')
    logout(@Req() req: any) {
        return this.usersService.logoutUser(
            req.user.userId,
            req.user.sessionId,
        );
    }

    @UseGuards(JwtAuthGuard)
    @Get('me')
    getMe(@Req() req: any) {
        return this.usersService.getMe(req.user.userId);
    }
}