import { Controller, Get, Post, Body } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { GoogleTokenDto } from './dto/create.user.dto.js';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Get()
    getUser() {
        return this.usersService.getUsers()

    }
    @Post('create')
    createUser(@Body() token: GoogleTokenDto) {
        return this.usersService.createUserService(token)
    }

}

