/**
 * This file contains the API for handeling and reading messages to and from devices. 
 * The API supports differents types of message formats, shell and json.
 * It handles the inturpretation and returns the data available for each format
 */
import Serial from '../test_serial.js';

class equipment_handler{
    /**
     * 
     * @param {equipment list} equipment - list of test equipment and its parameters
     */
    constructor(connections, equipment_config){
        this.equipment = {};
        this.is_connected = false;
        this.responce_timeout = 5000;
    }
    /**
     * 
     * @param {string} command_string 
     * @param {string list} args - Optional list of arguments that the test runner can 
     *                              add to the commands. For example set id command
     * @returns 
     */
    async send_command(command_string, args=[]){
        try{
            const command_info = await this.get_equipment_and_command(command_string);
            if(command_info.status === "error"){
                throw new Error(command_info.error);
            }
            let com_type = this.equipment[command_info.device]['com_type']||'undefined';
            switch(com_type){
                case 'serial':
                    let res = await this.equipment[command_info.device].interface.send_serial_command(
                        command_info.command,
                        this.equipment[command_info.device].format,
                        args
                    );
                    return res;
                    break;
                case 'undefined':
                    throw new Error("Unrecognized device or com_type missing");
                    break;
                default:
                    throw new Error("Communication type "+com_type+" not recognized");
            }
            return {
                status: "ok",
                error: "",
            }
        }catch(error){
            return {
                status: "error",
                error: error.message,
            }
        }
    }

    async await_responce(command_string){
        try{
            let data;
            const command_info = await this.get_equipment_and_command(command_string);
            if(command_info.status === "error"){
                throw new Error(command_info.error);
            }
            let com_type = this.equipment[command_info.device]['com_type']||'undefined';
            switch(com_type){
                case 'serial':
                    // wait for serial responce and interpret the respons
                    return await this.equipment[command_info.device].interface.read_serial_responce(
                        command_info.command,
                        this.equipment[command_info.device].format,
                        this.responce_timeout
                    );
                    break;
                case 'undefined':
                    throw new Error("Unrecognized device or com_type missing");
                    break;
                default:
                    throw new Error("Communication type "+com_type+" not recognized");
            }
            throw new Error("Something when wrong in awaiting for responce");
        }catch(error){
            return {
                status: "error",
                error: error.message,
                value: null
            }
        }
    }

    async get_equipment_and_command(input) {
        let e = "";
        let inputString = input.replace(/\s/g, "");
        let len = inputString.length;
        let index =  inputString.indexOf(":$");
        let device = "";
        let command = "";
        if(index>0){
            device = inputString.substring(0, index);
            command = inputString.substring(index+2, len);
        }else{
            e = "':$' missing or incorrect in command: "+ input
        }
        return {
            status: e===""? "ok":"error",
            error: e,
            device: device,
            command: command
        };
    }

    async add_equipment(config, name){
        let equipment_conf = config.equipment;
        let ret = {status: "error"};
        try{
            if(equipment_conf === undefined){
                throw new Error("Missing equipment config in test config");
            }
            let com_type = equipment_conf['com_type']||'undefined';
            switch(com_type){
                case "serial":
                    if(!await equipment_conf.hasOwnProperty("baudrate")){
                        throw new Error("missing serial baudrate config for equipment config");
                    }
                    if(!(await equipment_conf.hasOwnProperty("usbVendorId")||
                            equipment_conf.hasOwnProperty("usbProductId"))){
                        throw new Error("Missing equipment identification");
                    }
                    let device = new Serial(config.json_commands);
                    ret = await device.add_port(equipment_conf, true);
                
                    if(ret.status === "ok"){
                        ret = await device.connect(equipment_conf.baudrate);
                        if(ret.status === "error"){
                            throw new Error("Unable to connect to equipment - "+ret.msg);
                        }
                    }else if(ret.status === "failed"){
                        throw new Error('Equipment: '+equip_name+" - not found, make sure the equipment is connected and you have granted access to it");
                    }else if(ret.status==="error"){
                        throw new Error(ret.error);
                    }else{
                        throw new Error("Unknown responce: "+ret+" - when geting available ports");
                        //TODO: log error in log file here
                    }
                    this.equipment[name] = {
                        com_type: com_type,
                        format: equipment_conf.format,
                        interface: device,
                    };  
                    break;
                default:
                    throw new Error("com type missing from equipment config");
            }
            return {
                status: 'ok',
                msg: ''
            };
        }catch(error){
            console.log(error);
            return {
                status: "error",
                msg: error.message,
            }
        }
    }

    /**
     * 
     * @param {Object} test_config Ajavascript objcet with the format {equipment:equipment config, json_commands: json command config}
     * @returns A status object
     */
    async identify_equipment(test_config){
        let equipment_conf = test_config.equipment;
        let ret = {status: "error"};
        try{
            if(equipment_conf === undefined){
                throw new Error("Missing equipment config in test config");
            }
            for(let equip_name in equipment_conf){
                let com_type = equipment_conf[equip_name]['com_type']||'undefined';
                if(this.equipment.hasOwnProperty(equip_name)){
                    ret.status = "redundant";
                    throw new Error("Equipment: "+equip_name+" - already connected");
                }
                switch(com_type){
                    case 'serial':
                        if(!await equipment_conf[equip_name].hasOwnProperty("baudrate")){
                            throw new Error("missing serial baudrate config for equipment: "+equip_name);
                        }
                        if(!(await equipment_conf[equip_name].hasOwnProperty("usbVendorId")||
                            equipment_conf[equip_name].hasOwnProperty("usbProductId"))){
                                throw new Error("Missing equipment identification");
                            }
                        let device = new Serial(test_config.json_commands);
                        ret = await device.finde_port(equipment_conf[equip_name]);
                    
                        if(ret.status === "ok"){
                            ret = await device.connect(equipment_conf[equip_name].baudrate);
                            if(ret.status === "error"){
                                throw new Error("Unable to connect to equipment: "+equip_name+" - "+ret.msg);
                            }
                        }else if(ret.status === "failed"){
                            throw new Error('Equipment: '+equip_name+" - not found, make sure the equipment is connected and you have granted access to it");
                        }else if(ret.status==="error"){
                            throw new Error(ret.error);
                        }else{
                            throw new Error("Unknown responce: "+ret+" - when geting available ports");
                            //TODO: log error in log file here
                        }
                        this.equipment[equip_name] = {
                            com_type: com_type,
                            format: equipment_conf[equip_name].format,
                            interface: device,
                        };
                        break;
                    case 'undefined':
                        throw new Error('Equipment '+equip_name+' missig com_type in config')
                    default: 
                        throw new Error('Unsuported com_type: '+com_type+', in equipment: '+equip_name);
                }       
                
            }
            this.is_connected = true;
            return {
                status: 'ok',
                msg: ''
            };
        }catch(error){
            return {
                status: ret.status,
                msg: error.message
            }
        }
    }

    async disconnect_all(){
        try{
            let ret;
            if(Object.keys(this.equipment).length===0){
                return {
                    status: 'error',
                    error: 'No connection astablihed'
                }
            }
            for(let equip_name in this.equipment){
                switch(this.equipment[equip_name].com_type){
                    case 'serial':
                        ret = await this.equipment[equip_name].interface.disconnect();
                        if(ret.status!="ok"){
                            throw new Error("Unable to disconnect equioment: "+equip_name+" - "+ret.msg)
                        }
                        //delete this.equipment[equip_name];
                        break;
                    default:
                        throw new Error("Error disconnecting equipment: "+equip_name+" - unknown com_type")
                }
            }
            this.equipment = {};
            return {
                status: 'ok',
                error: ''
            }
        }catch(error){
            return {
                status: 'error',
                msg: error.message
            }
        }
    }

    async check_connections(equipment_conf){
        if(equipment_conf === undefined){
            return{
                status: 'error',
                msg: 'Missing equipment config'
            }
        }
        for(let equip in equipment_conf){
            if(!this.equipment.hasOwnProperty(equip)){
                return {
                    status: 'failed',
                    msg: 'Not connected to equipment: '+equip
                }
            }
        }
        return {
            status: 'ok'
        }
    }
}

export default equipment_handler;

