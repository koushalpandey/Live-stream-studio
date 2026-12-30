import { Injectable, UnauthorizedException, BadRequestException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service.js";
import { TokenEncryptionService } from "../../utils/token-encryption.service.js";
import { google } from 'googleapis';
import * as crypto from 'crypto';
import { error } from "console";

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


    async handleCallback(code: string, state: string) {
        if (!code || !state) {
            throw new BadRequestException(
                'Authorization missing'
            )
        }
        const savedState = await this.prisma.oAuthState.findUnique({
            where: {
                state

            },
        });

        if (!savedState || savedState.platform !== "YOUTUBE" || savedState.expiresAt.getTime() < Date.now()) {
            throw new BadRequestException(
                'Invalid or expired OAuth'
            )
        };

        const consumed =
            await this.prisma.oAuthState.deleteMany({
                where: {
                    id: savedState.id,
                    state,
                    platform: 'YOUTUBE',
                    expiresAt: {
                        gt: new Date(),
                    },
                },
            });

        if (consumed.count !== 1) {
            throw new BadRequestException(
                'OAuth state already used or expired',
            );
        }
        const userId = savedState.userId;

        const OauthClient = this.createOAuthClient()

        const { tokens } = await OauthClient.getToken(code);

        if (!tokens.access_token) {
            throw new BadRequestException(
                'Google access token not received',
            );
        }

        OauthClient.setCredentials(tokens);


        const youtube = google.youtube({ version: 'v3', auth: OauthClient });

        const channelResponse = await youtube.channels.list({
            part: ['snippet'],
            mine: true,
        });


        const channel = channelResponse.data.items?.[0];

        if (!channel?.id) {
            throw new BadRequestException(
                'No YouTube channel found',
            );
        }

        const existingConnection =
            await this.prisma.socialConnection.findUnique({
                where: {
                    userId_platform: {
                        userId,
                        platform: 'YOUTUBE',
                    },
                },
            });

        const refreshToken =
            tokens.refresh_token ??
            (
                existingConnection?.encryptedRefreshToken
                    ? this.encryption.decrypt(
                        existingConnection.encryptedRefreshToken,
                    )
                    : null
            );

        if (!refreshToken) {
            throw new BadRequestException(
                'Google refresh token missing. Please authorize again.',
            );
        }

        const encryptedRefreshToken =
            this.encryption.encrypt(refreshToken);

        const thumbnail =
            channel.snippet?.thumbnails?.high?.url ??
            channel.snippet?.thumbnails?.default?.url ??
            null;

        const customUrl =
            channel.snippet?.customUrl ?? null;

        const profileUrl = customUrl
            ? `https://www.youtube.com/${customUrl}`
            : `https://www.youtube.com/channel/${channel.id}`;

        const scopes = tokens.scope
            ? tokens.scope.split(' ')
            : [this.scope];


        const connection =
            await this.prisma.socialConnection.upsert({
                where: {
                    userId_platform: {
                        userId,
                        platform: 'YOUTUBE',
                    },
                },

                create: {
                    userId,
                    platform: 'YOUTUBE',

                    platformUserId: channel.id,
                    username: customUrl,
                    displayName:
                        channel.snippet?.title ?? 'YouTube Channel',
                    avatarUrl: thumbnail,
                    profileUrl,

                    encryptedRefreshToken,

                    tokenExpiresAt: tokens.expiry_date
                        ? new Date(tokens.expiry_date)
                        : null,

                    scopes,
                    status: 'CONNECTED',
                    connectedAt: new Date(),
                    disconnectedAt: null,
                    lastSyncedAt: new Date(),
                },

                update: {
                    platformUserId: channel.id,
                    username: customUrl,
                    displayName:
                        channel.snippet?.title ?? 'YouTube Channel',
                    avatarUrl: thumbnail,
                    profileUrl,

                    encryptedRefreshToken,

                    tokenExpiresAt: tokens.expiry_date
                        ? new Date(tokens.expiry_date)
                        : null,

                    scopes,
                    status: 'CONNECTED',
                    disconnectedAt: null,
                    lastSyncedAt: new Date(),
                },
            });

        return {
            connectionId: connection.id,
            channelName: connection.displayName,
        };
    }; // end handleCallback

    async handleAuthorizationDenied(state?: string) {
        if (!state) {
            return;
        }

        await this.prisma.oAuthState.deleteMany({
            where: {
                state,
                platform: 'YOUTUBE',
            },
        });
    }; // end handleAuthorizationDenied




}