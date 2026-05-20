import mongoose from 'mongoose'

const sessionSchema = new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'MyModel',
        required:true
    },
    refreshToken:{
        type:String,
        required:true
    }
    ,
    ip:{
        type:String,
        required : true
    },
    useragent : {
        type:String,
        required:true
    }
    ,
    revoked :{
        type:Boolean,
        default:false
    }

},{
    timestamps:true
})
const sessionModel = mongoose.model('Session',sessionSchema)
export default sessionModel