import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsIn,
} from 'class-validator';

export class GoogleTokenDto {
    @IsString()
    @IsNotEmpty()
    googleToken!: string;

    @IsOptional()
    @IsString()
    deviceId?: string;

    @IsOptional()
    @IsString()
    deviceName?: string;

    @IsOptional()
    @IsIn(['android', 'ios'])
    deviceType?: string;
}