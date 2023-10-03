/**
 * This file contains the API for handeling and reading messages to and from devices. 
 * The API supports differents types of message formats, shell and json.
 * It handles the inturpretation and returns the data available for each format
 */
//import Serial from './test_serial.js';

class equipment_handler{
    /**
     * 
     * @param {equipment list} equipment - list of test equipment and its parameters
     */
    constructor(connections, equipment_config){
        this.equipment = {};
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
                    await this.equipment[command_info.device].interface.send_serial_command(
                        command_info.command,
                        args,
                        this.equipment[command_info.device].format
                    );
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
                    e = "Unrecognized device or com_type missing";
                    break;
                default:
                    e = "Communication type "+com_type+" not recognized";
            }
            return {
                status: "ok",
                error: "",
                value: data
            }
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

    async identify_equipment(conected_equipment, equipment_conf){
        let device_found = false;
        let connection_info;
        for(let equip_name in equipment_conf){
            let com_type = equipment_conf[equip_name]['com_type']||'undefined';
            for(let connection of conected_equipment){
                connection_info=connection.equipment_info;
                if(connection_info.com_type != com_type){
                    continue;
                }
                switch(com_type){
                    case 'serial':
                        console.log("Serial")
                        if(await this.identify_serial(connection_info, equipment_conf[equip_name])){
                            device_found = true;
                            continue;
                        }
                        break;
                    case 'undefined':
                        return {
                            status: 'error',
                            error: 'Equipment '+equip_name+' missig com_type in config'
                        }
                    default: 
                        return{
                            status: 'error',
                            error: 'Unsuported com_type in config: '+com_type
                        }
                }
            }            
            //return error if no device was found for config
            if(!device_found){
                return {
                    status: 'error',
                    error: 'Could not finde equipment: '+equip_name
                }
            }
            this.equipment[equip_name] = {
                com_type: com_type,
                format: equipment_conf[equip_name].format,
                interface: connection_info.interface

            };
        }
        console.log(this.equipment);
        return {
            status: 'ok',
            error: ''
        };
    }

    async identify_serial(connection, equip_config){
        for(let identifyer in connection.ids){
            if(equip_config.hasOwnProperty(identifyer)){
                if(connection.ids[identifyer]===equip_config[identifyer]){
                    return true;
                }
                break;
            }
        }
        return false;
    }
}

export default equipment_handler;

