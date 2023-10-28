class Serial {
  constructor() {
    this.port = null;
    this.reader = null;
    this.writer = null;
    this.status = false;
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

  async read(timeout) {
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
        if (receivedText.includes("\n")) {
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

  async write(data) {
    try {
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

  async send_serial_command(command, args=[], format){
    try{
      switch(format){
        case 'json':
          // Here the device sends a serial command
          break;
        case 'shell':
          let command_string = command;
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
      switch(format){
        case "json":
          break;
        case "shell":
          let res = await this.read(timeout);
          if(res.status==="ok"){
            return await this.parse_shell_format(res.responce, command);
          }else{
            throw new Error(res.error);
          }
        break;
        default:
          throw new Error("unsuported serial format");
      }
      return {
        status: e==="" ? "ok" : "error",
        value: null,
        error: e,
      }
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
}

export default Serial;