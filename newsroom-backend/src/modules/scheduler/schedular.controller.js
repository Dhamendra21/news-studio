
import { getSchedulerStatus } from "./schedular.service.js";

export const getStatus = async(req, res)=>{
    const status = getSchedulerStatus();
    
   return res.status(200).json({
        success:true,
        data:status
    })
}