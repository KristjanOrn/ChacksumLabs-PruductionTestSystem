/**
 * Class that creates the connection to equipment. One instance 
 * of the class should be asosiated with a single device. 
 */
import Serial from '../test_serial.js';

class connection_handler{
    constructor(){
        this.equipment_info = {};
        this.con_status = false;
    }

    async connect_serial_device(){
        if(this.con_status){
            return {
                statur: 'error',
                error: 'Instance already connected'
            }
        }
        this.con_status = true;
        try{
            let device = new Serial();
            let ret = await device.connect();
            if(ret.status === "error"){
                throw new Error(ret.error);
            }
            const portInfo = await device.port.getInfo()
            let vendorId = portInfo.usbVendorId;

            this.equipment_info={
                interface: device,
                com_type: 'serial',
                ids:{
                    vendor_id: vendorId
                }
            }
            return {
                status: 'ok',
                error: '',
            };
        }catch(error){
            return {
                status: 'error',
                error: error.message,
            };
        }
    }

    async disconnect(){
        if(Object.keys(this.equipment_info).length===0){
            return {
                status: 'error',
                error: 'No connection astablihed'
            }
        }
        switch(this.equipment_info.com_type){
            case 'serial':
                return this.equipment_info.interface.disconnect();
                break;
        }
        return {
            status: 'ok',
            error: ''
        }
    }

    async get_equipment_info(){
        return this.equipment_info;
    }

}
export default connection_handler;
