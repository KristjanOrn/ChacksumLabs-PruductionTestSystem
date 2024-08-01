class Serial {
  constructor(json_commands) {
    this.port = null;
    this.reader = null;
    this.writer = null;
    this.status = false;
    this.json_commands = json_commands;
  }

  async connect(speed) {
    try {
      await this.port.open({ baudRate: speed });

      this.reader = await this.port.readable.getReader();
      this.writer = await this.port.writable.getWriter();
      
      this.status = true;
      console.log("Connected to serial port");
      return {
        status: "ok",
      };
    } catch (error) {
      return {
        status: "error",
        msg: error.message
      };
    }
  }

  async disconnect() {
    try {
      if (this.reader) {
        await this.reader.cancel();
        await this.reader.releaseLock();
        this.reader = null;
      }

      if (this.writer) {
        await this.writer.close();
        await this.writer.releaseLock();
        this.writer = null;
      }

      if (this.port) {
        await this.port.close();
      }

      this.status = false;
      console.log("Disconnected from serial port");
      return {
        status: "ok",
        msg: ""
      };
    } catch (error) {
      return {
        status: "error",
        msg:error.message
      };
    }
  }

  async read(timeout, format) {
    try {
      let receivedText = "";
      while (true) {
        const { value, done } = await Promise.race([
          this.reader.read(),
          this.timeoutPromise(timeout).then(()=> {throw new Error('Timeout')}),
        ]);
        if (done) {
          break;
        }
        const chunk = new TextDecoder().decode(value);
        receivedText += chunk;
        if (receivedText.includes("\n") && format == "shell") {
          break;
        }
        if(receivedText.includes("}") && format == "json"){
          break;
        }
      }
      return {
        status: "ok", 
        response: receivedText.trim()
      }


    } catch (error) {
      return {
        status: "error",
        msg: error.message, 
        response: ""
      }
    }
  }

  async write(data, format) {
    try {
      if(format ==="shell"){
        data += '\n';
      }else if(format === "json"){
        // termination char '}' is part of the json string, no need for additional char
      }
      console.log(data);
      const dataToSend = new TextEncoder().encode(data);
      await this.writer.write(dataToSend);
      await this.writer.ready;
      return {
        status: "ok",
      }
    } catch (error) {
      return {
        status: "error",
        msg: "Failed to write '"+data+"' to serial port"
      }
    }
  }

  timeoutPromise(timeout) {
    return new Promise((resolve) => setTimeout(resolve, timeout));
  }

  async get_status(){
    return this.status;
  }

  async send_serial_command(command, format, args=[]){
    try{
      let ret;
      let command_string;
      switch(format){
        case 'json':
          // Here the device sends a serial command
          if(!this.json_commands.hasOwnProperty(command)){
            throw new Error("reference to Json command: "+command+" - not found in DUT JSON Commands");
          }
          command_string = this.json_commands[command];
          if(args.length>0){
            command_string['id'] = args[0];
          }
          ret = await this.write(JSON.stringify(command_string), "json");
          if(ret.status === "error"){
            throw new Error(ret.msg);
          }
          break;
        case 'shell':
          command_string = command;
          for(let arg of args){
            command_string += ("|"+arg);
          }
          let write_status = await this.write(command_string, "shell");
          if(write_status.status === "error"){
            throw new Error(write_status.msg);
          }
          break;
        default:
          throw new Error("Unsupported serial format");
      }
      return {
        status: "ok",
      }
    }catch(error){
      return {
        status: "error",
        value: null,
        msg: error.message,
      }
    }
  }

  async read_serial_response(command, format, timeout=5000){
    try{
      let res;
      switch(format){
        case "json":
          res = await this.read(timeout, "json");
          if(res.status==="ok"){
            return await this.parse_json_format(res.response, this.json_commands[command]);
          }else{
            throw new Error(res.msg);
          }
          break;
        case "shell":
          res = await this.read(timeout, "shell");
          if(res.status==="ok"){
            return await this.parse_shell_format(res.response, command);
          }else{
            throw new Error(res.msg);
          }
        break;
        default:
          throw new Error("unsupported serial format");
      }
      throw new Error("Something went wrong when reading from serial")
    }catch(error){
      return {
        status: "error",
        value: null,
        msg: error.message,
      }
    }
  }
  
/**
 *  Takes in equipment config and looks for a already approved serial port to connect to and sets this.port
 * @param {*} equipment_conf 
 * @returns status object, status: 'ok' if serial port found, 
 *          status: 'unauthorized' if not found in list of available ports
 */
  async find_port(equipment_conf){
    const ports = await navigator.serial.getPorts();

    let port_info;
    for(let port of ports){
      port_info = port.getInfo();
      for(let conf in equipment_conf){
        if(port_info.hasOwnProperty(conf)){
          if(equipment_conf[conf]===port_info.usbProductId||
            equipment_conf[conf]===port_info.usbVendorId
            ){
            this.port = port;
            return {
              status: 'ok',
            }
          }
        }
      }
    }
    return {
      status: 'failed',
    }
  }

  async add_port(equipment_conf, use_filter = false) {
    try {
      let filter = use_filter ? {} : null;
  
      if (use_filter) {
        if (equipment_conf.hasOwnProperty("usbVendorId")) {
          filter.usbVendorId = equipment_conf.usbVendorId;
        }
        if (equipment_conf.hasOwnProperty("usbProductId")) {
          filter.usbProductId = equipment_conf.usbProductId;
        }
      }
      console.log(filter)
      const port = await navigator.serial.requestPort({filters:[filter]});
      let port_info = port.getInfo();
      if(port_info.usbProductId === equipment_conf.usbProductId||
          port_info.usbVendorId === equipment_conf.usbVendorId){
        this.port = port;
      }else{
        throw new Error("Selected port did not match the selected equipment")
      }
      return {
        status: "ok",
      };
    } catch (error) {
      console.log(error);
      return {
        status: 'error',
        msg: "Unable to open serial port",
      };
    }
  }

  async parse_shell_format(response, command){
    // Responses ar on the format
    // "ok-value" where "-value" is optional
    let e = "";
    let status;
    let value;
    response = response.replace(/\s/g, "");
    let len = response.length;
    let index =  response.indexOf("|");
    if(index > 0){
      status = response.substring(0, index);
      value = response.substring(index+1, len);
      try{
        if(value === "null"){
          value=null;
        }else{
          value = Number(value);
        }
      }catch(error){ 
        e = "Return value must be a number"
      }
    }else{
      status = response;
      value = null;
    }

    if(status != "ok"){
      e = "Failed to acknowledge response at command: "+command
    }
    
    return {
      status: e==="" ? "ok" : "error",
      msg: e,
      value: value
    }
  }

  async parse_json_format(response_string, command){
    try{
      if(!this.is_valid_JSON(response_string)){
        throw new Error("Response not a valid json format");
      }
      let response = JSON.parse(response_string);
      if(!response.hasOwnProperty("status")){
        throw new Error("Missing status in response");
      }
      if(response.status === "error"){
        if(response.hasOwnProperty("debug")){
          throw new Error("Error at command: "+command.command+" - Device responded with: "+ response.debug)
        }else{
          throw new Error("Error at command: "+command.command+" - No debug message provided by device");
        }
      }
      if(response.status !="ok"){
        throw new Error("Device responded with unsupported status: "+response.status+" - at command: "+command.command);
      }
      if(!response.hasOwnProperty("ack")){
        throw new Error("Missing acknowledgement in response");
      }
      if(response.ack != command.command){
        throw new Error("Failed to acknowledge response, expected: "+response.ack+" - but got: "+command.command);
      }
      if(!response.hasOwnProperty("result")){
        return{
          status: "ok"
        };
      } 
      let value = response.result;
      try{
        if(value === "null"){
          value=null;
        }else{
          value = Number(value);
        }
      }catch(error){ 
        throw new Error("Return value must be a number");
      }

      return {
        status: "ok",
        value: value
      }

    } catch(error){
      return{
        status:"error",
        msg: error.message,
      }
    }   
  }

  async is_valid_JSON(jsonString) {
    try {
      JSON.parse(jsonString);
      return true;
    } catch (error) {
      return false;
    }
  }
}

export default Serial;