import userModel from '../model/auth.model.js'
import crypto from 'crypto'
import config from '../config/config.js'
import jwt from 'jsonwebtoken'
import sessionModel from '../model/session.model.js';
import bcrypt from 'bcrypt'

export async function authController(req,res){
    const {username,email,password}=req.body;
    const isAlreadyExist= await userModel.findOne({
        $or:[{username},{email}]
    })
    if(isAlreadyExist){
      return  res.status(409).json({
            message:'User with this username or password is already exists'
        })
    }
    const hashPassword= await bcrypt.hash(password,10)
    const user= await userModel.create({
        username,
        email,
        password:hashPassword
    })

    const refreshToken = jwt.sign({id:user._id},config.JWT_SECRET)
    res.cookie("refreshToken",refreshToken,{
        httpOnly:true,
        secure:true,
        sameSite:true,
        maxAge:7 * 24 * 60 * 60 * 1000
    })
    const hashRefreshToken = crypto.createHash('sha256').update(refreshToken).digest('hex')
    const sessionToken = await sessionModel.create({
        user : user._id,
        refreshToken:hashRefreshToken,
        ip:req.ip,
        useragent:req.headers['user-agent']
    })
    const accessToken = jwt.sign({
        id:user._id,
        sessionid :sessionToken._id
    },config.JWT_SECRET,{
        expiresIn:'15m'
    })

    res.status(201).json({
        user:{
            username,
            email
        },
        accessToken,sessionToken
    })
}

export async function get(req, res) {
  try{
    const header=req.headers.authorization;
    if(!header ){
        return res.status(401).json({
            message:'Token is required '
        })
    }
    const token = header.split(' ')[1]
    const decoded = jwt.verify(token,config.JWT_SECRET)
    res.status(200).json({
        message:"The access is granted ",
        user:{
            id:decoded.id,
            token
        }
    })
  }
  catch{
    res.status(401).json({
        message:"Invalid or Expired Token"
    })
  }
}

export async function refreshToken(req,res){
    try {
        const refreshToken= req.cookies.refreshToken
        if(!refreshToken){
            return res.status(401).json({
                message:"Token is not present"
            })
        }
        const correctToken = jwt.verify(refreshToken,config.JWT_SECRET)
        const hashedToken = crypto.createHash('sha256').update(refreshToken).digest('hex')
        const session = await sessionModel.findOne({
            refreshToken : hashedToken,
            revoked:false,
        })
        if(!session){
            return res.status(400).json({
                message : "INVALID TOKEN"
            })
        }

        const newAccessToken= jwt.sign({
            id:correctToken.id
        },config.JWT_SECRET,{
            expiresIn:'15m'
        })
        res.status(200).json({
            message:"Token generated successfully",
            newAccessToken
        })
    }
    catch (error){
        console.log("Some Errors",error)
        return res.status(401).json({
            message :"The token you provided is invalid or expired"
        })
    }
}

export async function login(req,res){
    const {email,password}=req.body
    try {
        if(!email || !password){
            return res.status(400).json({
                message:"Please Enter Email or password first",
            })
        }
        const user = await userModel.findOne({email})
        if(!user){
            return res.status(400).json({
                message : "user does not exist so create an account first "
            })
        }

        const isPasswordValid = await bcrypt.compare(password, user.password)
        if(!isPasswordValid){
            return res.status(401).json({
                message : "Password is invalid"
            })
        }

        const refreshToken = jwt.sign({id :user._id},config.JWT_SECRET,{
            expiresIn : "7d"
        })
        res.cookie("refreshToken" ,refreshToken,{
            httpOnly:true,
            secure:true,
            sameSite:true,
            maxAge: 7 * 24 * 60 *  60 * 1000
        })
        const hashRefreshToken = crypto.createHash('sha256').update(refreshToken).digest('hex')
        const sessionToken = await sessionModel.create({
            user:user._id,
            refreshToken : hashRefreshToken,
            ip :req.ip,
            useragent:req.headers['user-agent']
        })
        const accessToken = jwt.sign({id:user._id,
            sessionid : sessionToken._id
        },config.JWT_SECRET,{
            expiresIn : "15m"
        })
        res.status(200).json({
            message : "User is logged in Successfully",
            accessToken,
        })
    } catch (error) {
        console.log("Some errors has been occureded",error)
        res.status(400).json({
            message:"Internal server error"
        })
    }
}

export async function logout(req,res){
    try{
        const token = req.cookies.refreshToken;
        if(!token){
            return res.status(400).json({
                message:"Enter the Token"
            })
        }
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex')
        const session = await sessionModel.findOne({refreshToken:hashedToken})
        if(!session){
            return res.status(400).json({
                message : "Invalid Token"
            })
        }
        session.revoked=true;
        await session.save()
        res.clearCookie('refreshToken')
        res.status(200).json({
            message : "Logged out Successfully"
        })
    }
    catch(error){
        res.status(500).json({
            message : "Internal server error"
        })
    }
}

export async function logoutAll(req, res) {
    try{
        const refreshToken = req.cookies.refreshToken;
        if (!refreshToken) {
            return res.status(400).json({
                message: "No Token is available"
            });
        }

        const decoded = jwt.verify(refreshToken, config.JWT_SECRET);

        const sessionReport = await sessionModel.deleteMany({
            user: decoded.id
        });

        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: true,
            sameSite: true
        });

        res.status(200).json({
            message: "Logged out from all devices successfully",
            devicesRemoved: sessionReport.deletedCount 
        })
    }
    catch(error){
        res.status(500).json({
            message : "Internal server error"
        })
    }
}