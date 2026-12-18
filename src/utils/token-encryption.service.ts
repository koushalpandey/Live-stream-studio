import {
    Injectable,
    InternalServerErrorException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class TokenEncryptionService {
    private readonly key: Buffer;

    constructor(private readonly config: ConfigService) {
        const hexKey = this.config.get<string>(
            'YOUTUBE_TOKEN_ENCRYPTION_KEY',
        );

        if (!hexKey || !/^[0-9a-fA-F]{64}$/.test(hexKey)) {
            throw new Error(
                'YOUTUBE_TOKEN_ENCRYPTION_KEY must be 64 hex characters',
            );
        }

        this.key = Buffer.from(hexKey, 'hex');
    }

    encrypt(value: string): string {
        try {
            const iv = crypto.randomBytes(12);

            const cipher = crypto.createCipheriv(
                'aes-256-gcm',
                this.key,
                iv,
            );

            const encrypted = Buffer.concat([
                cipher.update(value, 'utf8'),
                cipher.final(),
            ]);

            const authTag = cipher.getAuthTag();

            return [
                iv.toString('hex'),
                authTag.toString('hex'),
                encrypted.toString('hex'),
            ].join(':');
        } catch {
            throw new InternalServerErrorException(
                'Token encryption failed',
            );
        }
    }

    decrypt(value: string): string {
        try {
            const [ivHex, tagHex, encryptedHex] = value.split(':');

            if (!ivHex || !tagHex || !encryptedHex) {
                throw new Error('Invalid encrypted token format');
            }

            const decipher = crypto.createDecipheriv(
                'aes-256-gcm',
                this.key,
                Buffer.from(ivHex, 'hex'),
            );

            decipher.setAuthTag(Buffer.from(tagHex, 'hex'));

            const decrypted = Buffer.concat([
                decipher.update(
                    Buffer.from(encryptedHex, 'hex'),
                ),
                decipher.final(),
            ]);

            return decrypted.toString('utf8');
        } catch {
            throw new InternalServerErrorException(
                'Token decryption failed',
            );
        }
    }
}