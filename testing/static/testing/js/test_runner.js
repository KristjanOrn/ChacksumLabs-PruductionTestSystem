class TestRunner{
    constructor(config, commands, type, config_id, equipment_handler, ui_callback){
      this.test_config=config;
      this.json_commands=commands;
      this.test_config_id = config_id;
      this.device_type = type;
      this.equipment = equipment_handler;
      this.responce_timeout = 5000;
      this.test_report = {};
      this.dut_id = 0;
      this.sub_assembly_ids=[];
      this.stop_test = false;
      this.update_ui = ui_callback;
    };

    /* Requests new ID from backend, returnes a promes of new ID
    TODO: Add error handling*/
    async get_new_id(){
      return new Promise((resolve)=>{
        var formdata = new FormData();
        formdata.append("device_type", this.device_type);
        $.ajax({
          url: 'api/get_new_id',
          type: 'POST',
          data: formdata,
          contentType: false,
          processData: false,
          success: function(id) {
              resolve(id);
          }
        });
      });
    }

    /* Runs a sequens of commands expecting a 'ok' responce*/
    async run_commands(commands){
      for (const entry of commands) {
        //const [device, command] = await this.get_equipment_and_command(entry);
        try{
            await this.equipment.send_command(entry);
            let res = await this.equipment.await_responce(entry);

            if(res.status === "error"){
                throw new Error(res.error);
            }
            /* await this.equipment[device].write(command);
            let value = await this.equipment[device].read(this.responce_timeout);
            if(value.error){
                if(value.error.message ==='Timeout'){
                    console.log("timeout error at: "+command);
                    throw new Error('Timeout getting responce at command: '+command);
                }
            }
            if(value.data!="ok"){
                throw new Error("unknown-responce '"+value.data+"' at command: "+command);
            } */
        }catch(error){
            console.log(error)
            return {
                status: "error",
                error: error.message
            };
        }       
      }
      return {
        status: "ok",
        error: ""
      };
    }

    /* Reads ID from DUT, if no ID assigned to device, should return 'null' */
    async get_device_id(entry){
      try{
        const [device, command] = await this.get_equipment_and_command(entry[0]);
        await this.equipment[device].write(command);
        let value = await this.equipment[device].read(this.responce_timeout);

        if(value.error){
            if(value.error.message ==='Timeout'){
                throw new Error("Timeout getting responce at command: "+command);
            }
        } 
        return {error: null, data: value.data};
      }catch(error){
        console.log(error)
        return {error: error, data: null};
      }
    }

    async set_dut_id(id, entry){
        try{
            const [device, command] = await this.get_equipment_and_command(entry[0]);
            await this.equipment[device].write(command);
            let value = await this.equipment[device].read(this.responce_timeout);
            if(value.data!="ok"){
                throw new Error('unknown-responce at command: '+command);
            }
            await this.equipment[device].write(String(id));
            value = await this.equipment[device].read(this.responce_timeout);
            if(value.error){
                if(value.error.message ==='Timeout'){
                    throw new Error("Timeout getting responce at command: "+command);
                }
            }
            if(value.data!="ok"){
                throw new Error('unknown-responce at command: '+command);
            }
            return {error: null, data: value.data};
          }catch(error){
            console.log(error)
            return {error: error, data: null};
          }
    }

    /*  check if device has ID
        get ID from back end with ajax request
        if no ID get sub assembly IDs from device under test.*/
    async identify(config){ 
      let run_time = performance.now();   
      let first_test = false;
      for (const [device, entries] of Object.entries(config)) {
        try{
            if(entries['setup']){ // Run setup commands
                let res = await this.run_commands(entries['setup']);
                if(res.error){
                    throw new Error(res.error);
                }
            }
            if(this.stop_test){
                return;
            }       
            var id = await this.get_device_id(entries['get']);
            if(id.error){
                throw new Error(id.error);
            }
            if(this.stop_test){
                return;
            }
            if(device === "dut"){
                if(id.data==="null"){
                    let new_id = await this.get_new_id();
                    let res = await this.set_dut_id(new_id, entries['set']);
                    first_test=true;
                    if(res.error){
                        throw new Error(res.error);
                    }
                    this.dut_id=new_id;
                }else{
                    this.dut_id = Number(id.data);
                }
            }else{
                this.sub_assembly_ids.push(id.data);
            }
            run_time = Math.trunc(performance.now()-run_time);
            await this.write_identify_results("identify", "Assigne or get ID from DUT", first_test, this.dut_id, "", run_time, "Passed");
            //this.update_ui("Identify", "Assigne or get ID from DUT", "",true);
            await this.update_ui("identify", this.test_report["identify"]);
        }catch(error){
            console.log(error)
            this.stop_test = true;
            run_time = Math.trunc(performance.now()-run_time);
            await this.write_identify_results("identify", "Assigne or get ID from DUT", first_test, this.dut_id, error, run_time,"Failed");
            //this.update_ui("Identify", "Assigne or get ID from DUT", error,false);
            await this.update_ui("identify", this.test_report["identify"]);
            return;
        }
      }
    }

    async is_key_stage(stage, stage_config){
      if(stage === "equipment"){
        console.log("Encountered key stage Equipment");
        //this.equipment = await this.set_serial_interfaces(this.serial, stage_config)
        return true;
      }
      if(stage === "setup"){
        console.log("Encountered key stage Setup");
        return true;
      }
      if(stage === "identify"){
        console.log("Encountered key stage identify");
        await this.identify(stage_config);
        return true;
      }
      return false;
    }

    async run_stage(stage_name, stage_config){
        let run_time = performance.now();
        let value = {error:null,data:null};
        let res;
        if(await this.is_key_stage(stage_name, stage_config)){
            return;
        }
        if(!stage_config.description){
            stage_config.description = "";
        }
        try{ 
            console.log("Running test: "+stage_name);
            if(stage_config['setup']){ // Run setup commands
                let res = await this.run_commands(stage_config['setup']);
                if(res.error){
                    throw new Error(res.error);
                }
            }
            if(this.stop_test){
                return;
            }
            if(stage_config['test']){
                //const [device, command] = await this.get_equipment_and_command(stage_config['test'][0]);
                //await this.equipment[device].write(command);
                await this.equipment.send_command(stage_config['test'][0]);
                res = await this.equipment.await_responce(stage_config['test'][0]);
                console.log(res);
                if(res.status === "error"){
                    throw new Error(res.error);
                }
                /* value = await this.equipment[device].read(this.responce_timeout);
                if(value.error){
                    if(value.error.message ==='Timeout'){
                        throw new Error("Timeout getting responce at command: "+command);
                    }
                } */
                let criteria = stage_config['criteria'];
                console.log(res.value);
                console.log(criteria['equals'])
                if(criteria['max']&&criteria['min']){
                    if(res.value>=Number(criteria['max'])||res.value<=criteria['min']){
                        throw new Error("Test value out of range, expected max: "+criteria['max']+"  min: "+criteria['min']+"  but recived: "+res.value);
                    }
                }else if(criteria['equals']){
                    if(res.value!==Number(criteria['equals'])){
                        throw new Error("Test value out of range, expected: "+criteria['equals']+"  but recived: "+res.value);
                    }
                }else{
                    throw new Error("Missing variables");
                }
            }else{
                throw new Error("missing test entry");
            }
            if(this.stop_test){
                return;
            }
            if(stage_config['destroy']){ // Run setup commands
                console.log("destroying test setup")
                let res = await this.run_commands(stage_config['destroy']);
                if(res.error){
                    throw new Error(res.error);
                }
            }
            run_time = Math.trunc(performance.now()-run_time);
            await this.write_results("Passed", stage_name, stage_config, Number(res.value), "",run_time);
            this.update_ui(stage_name, this.test_report[stage_name]);
        }catch(error){
            console.log(error);
            run_time = Math.trunc(performance.now()-run_time);
            await this.write_results("Failed", stage_name, stage_config, Number(res.value), error.message,run_time);
            this.update_ui(stage_name, this.test_report[stage_name]);
            //this.update_ui(stage_name, stage_config.description, error.message, false);
            return;
        }
    }    

    async write_identify_results(stage_name, description, first_test, id, e, time, result){
        let results = {
            [stage_name]:{
                description: description,
                first_test: first_test,
                id: id,
                runtime: time,
                error: e,
                result: result
            }
        }
        this.test_report = Object.assign(this.test_report, results);
    }

    /** Write test stage result to buffer that will be sent to backend */
    async write_results(test_result, stage_name, stage_config, value, e, time){
        
        let results = {
            [stage_name]:{
            result: test_result,
            description: stage_config.description,
            criteria: stage_config.criteria,
            val: value,
            error: e,
            runtime: time
            }
        };
        

        this.test_report = Object.assign(this.test_report, results);
    }
    
    async save_results(){
      return new Promise((resolve)=>{
        let result = true;
        for (const key in  this.test_report) {
            if ( this.test_report.hasOwnProperty(key)) {
            if ( this.test_report[key].result === "Failed") {
                result = false;
                console.log("A test failed during run");
                break;
            }
            }
        }
        console.log("Saving results to database...");
        var formdata = new FormData();
        formdata.append("device_id", this.dut_id);
        formdata.append("device_type", this.device_type);
        formdata.append("report", JSON.stringify( this.test_report));
        formdata.append("result", result);
        formdata.append("id", this.test_config_id);

        $.ajax({
            url: 'api/device-add',
            type: 'POST',
            data: formdata,
            contentType: false,
            cache: false,
            processData: false,
            success: function(d) {
                console.log(d);
                if (d == "ok") {
                    resolve(true);
                }
            }
        });
      });
    }

    async stop_test_run(){
        this.stop_test = true;
    }

    async run_tests(){
      for(const stage_name of Object.keys(this.test_config)){
        await this.run_stage(stage_name, this.test_config[stage_name]);
        if(this.stop_test){
            console.log("Test stoped");
            return;
        }
      }
    }

    /* async set_serial_interfaces(interfaces, configs){
        let temp ={};
        for(const [equipment, entries] of Object.entries(configs)){
            for(const [vendorId, serial] of Object.entries(interfaces)){
                if(vendorId === String(entries.vendorid)){
                    temp[equipment]=serial;
                }
            }
        }
        return temp;
    } */

    async get_equipment_and_command(inputString) {
        inputString = inputString.replace(/\s/g, "");
        let len = inputString.length;
        let index =  inputString.indexOf(":$");
        let device = inputString.substring(0, index);
        let command = inputString.substring(index+2, len);
 
        return [device, command];
    }
  };
  export default TestRunner;