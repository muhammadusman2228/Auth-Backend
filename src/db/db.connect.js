import mongoose from 'mongoose'
import config from '../config/config.js';


async function connectDb(){
    await mongoose.connect(config.monngoURI);
    console.log('database is connected successfully')
}
export default connectDb