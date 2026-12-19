import "dotenv/config";
import { app } from "./app.js";
import connectDB from "./db/index.js";

const PORT = process.env.PORT || 8000;

connectDB()
.then(()=>{
    app.listen(PORT, ()=>{
        console.log(`Server is running at port :${PORT}`)
    })
})
.catch((err)=>{
    console.log("MONGO db connection failed !!! ", err);
    process.exit(1);
})



