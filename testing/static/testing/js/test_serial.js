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
        error: "", 
        responce: receivedText.trim()
      }


    } catch (error) {
      return {
        status: "error",
        error: error.message, 
        responce: ""
      }
    }
  }

  async write(data, format) {
    try {
      switch(format){
        case "shell":
          data += '\n';
          break;
        case "json":
          data += '}';
          break;
      }
      const dataToSend = new TextEncoder().encode(data);
      await this.writer.write(dataToSend);
      await this.writer.ready;
      return {
        status: "ok",
        error: ""
      }
    } catch (error) {
      return {
        status: "error",
        error: "Failed to write '"+data+"' to serial port"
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
            throw new Error("referance to Json command: "+command+" - not found");
          }
          command_string = this.json_commands[command];
          if(args.length>0){
            command_string['id'] = args[0];
          }
          console.log(command_string);
          ret = await this.write(JSON.stringify(command_string));
          if(ret.status != "ok"){
            throw new Error(ret.error);
          }
          break;
        case 'shell':
          command_string = command;
          for(let arg of args){
            command_string += ("|"+arg);
          }
          console.log(command_string);
          let write_status = await this.write(command_string);
          if(write_status.status != "ok"){
            throw new Error(write_status.error);
          }
          break;
        default:
          throw new Error("Unsuported serial format");
      }
      return {
        status: "ok",
        error: "",
      }
    }catch(error){
      return {
        status: "error",
        value: null,
        error: error.message,
      }
    }
  }

  async read_serial_responce(command, format, timeout=5000){
    try{
      let res;
      switch(format){
        case "json":
          res = await this.read(timeout, "json");
          if(res.status==="ok"){
            return await this.parse_json_format(res.responce, this.json_commands[command]);
          }else{
            throw new Error(res.error);
          }
          break;
        case "shell":
          res = await this.read(timeout, "shell");
          if(res.status==="ok"){
            return await this.parse_shell_format(res.responce, command);
          }else{
            throw new Error(res.error);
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
        error: error.message,
      }
    }
  }
  
/**
 *  Takes in equipment config and looks for a already approved serial port to connect to and sets this.port
 * @param {*} equipment_conf 
 * @retuns status object, status: 'ok' if serial port found, 
 *          status: 'unauthorised' if not found in list of available ports
 */
  async finde_port(equipment_conf){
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

  async parse_shell_format(responce, command){
    // Responses ar on the format
    // "ok-value" where "-value" is optional
    let e = "";
    let status;
    let value;
    responce = responce.replace(/\s/g, "");
    let len = responce.length;
    let index =  responce.indexOf("|");
    if(index > 0){
      status = responce.substring(0, index);
      value = responce.substring(index+1, len);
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
      status = responce;
      value = null;
    }

    if(status != "ok"){
      e = "Failed to acknowledge responce at command: "+command
    }
    
    return {
      status: e==="" ? "ok" : "error",
      error: e,
      value: value
    }
  }

  async parse_json_format(responce_string, command){
    try{
      if(!this.is_valid_JSON(responce_string)){
        throw new Error("Response not a valid json format");
      }
      let responce = JSON.parse(responce_string);
      if(!responce.hasOwnProperty("status")){
        throw new Error("Missing status in responce");
      }
      if(responce.status === "error"){
        if(responce.hasOwnProperty("debug")){
          throw new Error("Error at command: "+command.command+" - Device responded with: "+ responce.debug)
        }else{
          throw new Error("Error at command: "+command.command+" - No debug message provided by device");
        }
      }
      if(responce.status !="ok"){
        throw new Error("Device responded with unsupported status: "+responce.status+" - at command: "+command.command);
      }
      if(!responce.hasOwnProperty("ack")){
        throw new Error("Missing acknowledgement in responce");
      }
      if(responce.ack != command.command){
        throw new Error("Failed to acknowledge responce, expected: "+responce.ack+" - but got: "+command.command);
      }
      if(!responce.hasOwnProperty("result")){
        return{
          status: "ok"
        };
      } 
      let value = responce.result;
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