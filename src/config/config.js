import dotenv from 'dotenv'
dotenv.config()


const config={
   monngoURI: process.env.MONGOOSE_URI,
   JWT_SECRET:process.env.JWT_SECRET
}
export default config