class NativeCommandHandler{
  constructor(){
    this.supported_native_commands = [
      "delay"
    ];
  }

  async test_delay(time_ms){
    return new Promise(resolve => setTimeout(resolve, time_ms));
}

  async is_native_command(command){
    // if command does not contain :$
    // if command is part on list of supported commands 
    if(typeof command === 'object'){
      let entry = Object.keys(command)[0];
      if(this.supported_native_commands.includes(entry)){
        return true;
      }else{
        throw new Error('command entry "' + entry+': '+command[entry] + '" not recognized');
      }
    }else if(typeof command === 'string'){
      if(command.includes(":$") !== -1){
        return false;
      }else{
        return true;
      }
    }
    return false
  }

  async handle_native_command(command){
    let command_name = "";
    if(command===null){
      return{
        status:"error",
        msg:"Native command null or incomplete"
      }
    }
    if(typeof command === 'object'){
      command_name = Object.keys(command)[0];
    }
    switch(command_name){
      case 'delay':
        await this.test_delay(command.delay);
    }
  }
}
export default NativeCommandHandler;