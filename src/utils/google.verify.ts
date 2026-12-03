import client from "../config/OAuth.config.js"


export const verifyOAuthToken = async (token: string) => {
    try {
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID
        })
        const payload = ticket.getPayload()
        return {
            sucess: true,
            email: payload?.email,
            name: payload?.name,
            picture: payload?.picture,
            email_verified: payload?.email_verified,
            GoogleId: payload?.sub,
        }

    } catch (error) {

        return {
            sucess: false,

        }

    }
}