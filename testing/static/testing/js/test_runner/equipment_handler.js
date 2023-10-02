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

    async send_command(command_string){
        let e = "";
        const [device, command] = await this.get_equipment_and_command(command_string);
        let com_type = this.equipment[device]['com_type']||'undefined';
        switch(com_type){
            case 'serial':
                await this.equipment[device].interface.send_serial_command(
                    command,
                    this.equipment[device].format
                );
                break;
            case 'undefined':
                e = "Unrecognized device or com_type missing";
                break;
            default:
                e = "Communication type "+com_type+" not recognized";
        }
        return {
            status: e==="" ? "ok" : "error",
            error: e,
        }
    }

    async await_responce(command_string){
        let e = "";
        let data;
        const [device, command] = await this.get_equipment_and_command(command_string)
        let com_type = this.equipment[device]['com_type']||'undefined';
        switch(com_type){
            case 'serial':
                // wait for serial responce and interpret the respons
                console.log(this.equipment[device]);
                let responce = await this.equipment[device].interface.read_serial_responce(
                    command,
                    this.equipment[device].format,
                    this.responce_timeout
                );
                if(responce.status === "error"){
                    e = responce.error;
                    data = null;
                }else{
                    data = responce.value;
                }
                break;
            case 'undefined':
                e = "Unrecognized device or com_type missing";
                break;
            default:
                e = "Communication type "+com_type+" not recognized";
        }

        return {
            status: e==="" ? "ok" : "error",
            error: e,
            value: data
        }
    }

    
    
    async get_equipment_and_command(inputString) {
        inputString = inputString.replace(/\s/g, "");
        let len = inputString.length;
        let index =  inputString.indexOf(":$");
        let device = inputString.substring(0, index);
        let command = inputString.substring(index+2, len);
 
        return [device, command];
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

