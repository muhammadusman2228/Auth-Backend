import app from './src/app.js'
import connectDb from './src/db/db.connect.js';
connectDb()


app.listen(3000,()=>{
    console.log("Server is listening at the port number 3000")
})