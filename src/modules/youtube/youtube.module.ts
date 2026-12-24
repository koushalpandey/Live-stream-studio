import { Module } from "@nestjs/common";
import { YoutubeController } from "./youtube.controller.js";
import { YoutubeService } from "./youtube.service.js";
import { TokenEncryptionService } from "../../utils/token-encryption.service.js";



@Module({
    controllers: [YoutubeController],
    providers: [YoutubeService, TokenEncryptionService]
})

export class youtubeModule { }
