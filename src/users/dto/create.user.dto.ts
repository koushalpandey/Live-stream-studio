import { z } from 'zod'
import { createZodDto } from "nestjs-zod";


const googleTokenSchema = z.object({
    token: z.string()

})
export class GoogleTokenDto extends createZodDto(googleTokenSchema) { }


const CreateUserSchema = z.object({
    name: z.string(),


})