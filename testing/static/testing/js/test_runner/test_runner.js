import NativeCommandHandler from './native_command_handler.js';
class TestRunner{
    constructor(config, type, device_id, config_id, equipment_handler, ui_callback){
      this.test_config=config;
      //this.json_commands=commands;
      this.test_config_id = config_id;
      this.device_type = type;
      this.equipment = equipment_handler;
      this.response_timeout = 5000;
      this.test_report = {};
      this.dut_id = device_id;
      this.sub_assembly_ids=[];
      this.stop_test = false;
      this.update_ui = ui_callback;
      this.native_commands = new NativeCommandHandler();
    };

    /* Requests new ID from backend, returns a proems of new ID
    TODO: Add error handling*/
    async get_new_id(){
      return new Promise((resolve)=>{
        var form_data = new FormData();
        form_data.append("device_type", this.device_type);
        $.ajax({
          url: 'api/get_new_id',
          type: 'POST',
          data: form_data,
          contentType: false,
          processData: false,
          success: function(id) {
              resolve(id);
          }
        });
      });
    }

    /* Runs a sequins of commands expecting a 'ok' response*/
    async run_commands(commands){
      for (const entry of commands) {
        try{
            if(await this.native_commands.is_native_command(entry)){
                await this.native_commands.handle_native_command(entry);
                continue;
            }
            let res = await this.equipment.send_command(entry);
            if(res.status === "error"){
                throw new Error(res.msg);
            }
            res = await this.equipment.await_response(entry);
            if(res.status === "error"){
                throw new Error(res.msg);
            }
        }catch(error){
            return {
                status: "error",
                msg: error.message,
                value: null
            };
        }       
      }
      return {
        status: "ok",
      };
    }

    /* Reads ID from DUT, if no ID assigned to device, should return 'null' */
    async get_device_id(command){
      try{
        let res = await this.equipment.send_command(command);
        if(res.status === "error"){
            throw new Error(res.msg);
        }
        res = await this.equipment.await_response(command);
        if(res.status === "error"){
            throw new Error(res.msg);
        }
        if(!res.hasOwnProperty("value")){
            throw new Error("Missing result in response")
        }
        return res;
      }catch(error){
        console.log(error)
        return {
            status: "error",
            msg: error.message, 
            value: null};
      } 
    }

    async set_dut_id(id, command){
        try{
            let res = this.equipment.send_command(command, [id]);
            if(res.status === "error"){
                throw new Error(res.msg);
            }
            res = await this.equipment.await_response(command);
            if(res.status === "error"){
                throw new Error(res.msg);
            }else{
                return res;
            }
          }catch(error){
            return {
                status: "error",
                msg: error.message,
                value: null
            };
          }
    }

    /*  check if device has ID
        get ID from back end with ajax request
        if no ID get sub assembly IDs from device under test.*/
    async identify(config){ 
      let first_test = false;
      for (const [device, entries] of Object.entries(config)) {
        let run_time = performance.now();   
        try{
            if(!(device === "dut" && entries["manual-id"])){
                if(entries['setup']){ // Run setup commands
                    let res = await this.run_commands(entries['setup']);
                    if(res.status === "error"){
                        throw new Error(res.msg);
                    }
                }
                if(this.stop_test){
                    return;
                }       
                var id = await this.get_device_id(entries['get'][0]);
                if(id.status === "error"){
                    throw new Error(id.msg);
                }
                if(this.stop_test){
                    return;
                }
                if(device === "dut"){
                    if(id.value===null){
                        let new_id_res = await this.get_new_id();
                        if(new_id_res.status === "error" || new_id_res.status !="ok"){
                            throw new Error(new_id_res.msg);
                        }
                        let res = await this.set_dut_id(new_id_res.id, entries['set'][0]);
                        first_test=true;
                        if(res.status === "error"){
                            throw new Error(res.msg);
                        }
                        this.dut_id=new_id_res.id;
                    }else{
                        this.dut_id = Number(id.value);
                    }
                }else{
                    this.sub_assembly_ids.push(id.value);
                }
            }
            run_time = Math.trunc(performance.now()-run_time);
            await this.write_identify_results("identify", "Assign or get ID from DUT", first_test, this.dut_id, "", run_time, "Passed");
            await this.update_ui("identify", this.test_report["identify"]);
        }catch(error){
            this.stop_test = true;
            run_time = Math.trunc(performance.now()-run_time);
            await this.write_identify_results("identify", "Assign or get ID from DUT", first_test, this.dut_id, error.message, run_time,"Failed");
            await this.update_ui("identify", this.test_report["identify"]);
            return;
        }
      }
    }

    async is_key_stage(stage, stage_config){
      if(stage === "equipment"){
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
                res = await this.run_commands(stage_config['setup']);
                if(res.status === "error"){
                    throw new Error(res.msg);
                }
            }
            if(this.stop_test){
                return;
            }
            if(stage_config['test']){
                res = await this.equipment.send_command(stage_config['test'][0]);
                if(res.status === "error"){
                    throw new Error(res.msg);
                }
                res = await this.equipment.await_response(stage_config['test'][0]);
                if(res.status === "error"){
                    throw new Error(res.msg);
                }
                if(!res.hasOwnProperty("value")){
                    throw new Error("Missing result in response")
                }
                let criteria = stage_config['criteria'];
                if(criteria['max']||criteria['min']){
                    if(res.value>Number(criteria['max']) && criteria['max']){
                        throw new Error("Test value out of range, expected max: "+criteria['max']+"  but received: "+res.value);
                    }
                    if(res.value<criteria['min'] && criteria['min']){
                        throw new Error("Test value out of range, expected min: "+criteria['min']+"  but received: "+res.value);
                    }
                }else if(criteria['equals']){
                    if(res.value!==Number(criteria['equals'])){
                        throw new Error("Test value out of range, expected: "+criteria['equals']+"  but received: "+res.value);
                    }
                }else{
                    throw new Error("Test criteria not found in test stage "+stage_name);
                }
            }else{
                throw new Error("missing test entry in test stage "+stage_name);
            }
            if(this.stop_test){
                return;
            }
            if(stage_config['destroy']){ // Run setup commands
                console.log("destroying test setup")
                let res = await this.run_commands(stage_config['destroy']);
                if(res.status === "error"){
                    throw new Error(res.msg);
                }
            }
            run_time = Math.trunc(performance.now()-run_time);
            await this.write_results("Passed", stage_name, stage_config, Number(res.value), "",run_time);
            this.update_ui(stage_name, this.test_report[stage_name]);
        }catch(error){
            run_time = Math.trunc(performance.now()-run_time);
            await this.write_results("Failed", stage_name, stage_config, Number(res.value), error.message,run_time);
            this.update_ui(stage_name, this.test_report[stage_name]);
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

        if (this.dut_id === 0){
            console.log("Test run not saved to database");
            resolve(false);
        }else{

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
                        resolve(d);
                }
            });
        }
      });
    }

    async stop_test_run(){
        this.stop_test = true;
    }

    async run_tests(){
      for(const stage_name of Object.keys(this.test_config)){
        await this.run_stage(stage_name, this.test_config[stage_name]);
        if(this.stop_test){
            console.log("Test stopped");
            return;
        }
      }
    }
  };
  export default TestRunner;