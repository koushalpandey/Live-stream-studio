import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service.js";
import { TokenEncryptionService } from "../../utils/token-encryption.service.js";
import { google } from 'googleapis';
import * as crypto from 'crypto';

@Injectable()
export class YoutubeService {
    private readonly clientId: string;
    private readonly clientSecret: string;
    private readonly redirectUri: string;

    private readonly scope = 'https://www.googleapis.com/auth/youtube'

    constructor(
        private readonly prisma: PrismaService,
        private readonly config: ConfigService,
        private readonly encryption: TokenEncryptionService,

    ) {
        this.clientId = this.config.getOrThrow(
            "GOOGLE_CLIENT_ID"

        );
        this.clientSecret = this.config.getOrThrow(
            "GOOGLE_WEB_SECRET"
        );
        this.redirectUri = this.config.getOrThrow(
            "GOOGLE_YOUTUBE_REDIRECT_URI"
        )

    };

    private createOAuthClient() {
        return new google.auth.OAuth2(
            this.clientId,
            this.clientSecret,
            this.redirectUri

        )

    };
    // access_type 

    async createConnectionUrl(userId: string) {
        if (!userId) {
            throw new UnauthorizedException(
                'User authentication required',
            )
        }

        const state = crypto.randomBytes(32).toString('hex')

        await this.prisma.oAuthState.deleteMany({
            where: {
                userId,
                expiresAt: {
                    lt: new Date(),
                },
            },
        });

        await this.prisma.oAuthState.create({
            data: {
                userId,
                platform: 'YOUTUBE',
                state,
                expiresAt: new Date(
                    Date.now() + 5 * 60 * 1000,
                ),
            },
        });


        const googleauthclient = this.createOAuthClient();



        const authorizationUrl = googleauthclient.generateAuthUrl({
            access_type: 'offline',
            scope: [this.scope],
            state,
            prompt: 'consent',
            include_granted_scopes: true,

        });

        return {
            authorizationUrl
        };


    }



}