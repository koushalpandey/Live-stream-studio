import { Controller, Get } from '@nestjs/common'

@Controller()
export class AppController {
    @Get()
    getApp() {

        console.log("server has been started in 8000");

        return 'server has been started'
    }


}