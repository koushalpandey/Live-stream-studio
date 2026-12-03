import { OAuth2Client } from 'google-auth-library';

console.log('google id', process.env.GOOGLE_CLIENT_ID);
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);


export default client