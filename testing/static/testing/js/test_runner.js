class TestRunner{
    constructor(config, type, serial){
      console.log("Test instance created.");
      this.test_config=config['config'];
      this.test_config_id=config['id'];
      this.device_type = type;
      this.serial = serial;
      this.equipment ={};
      this.serial_timeout = 5000;
      this.test_report = {};
      this.test_table_html = "";
      this.dut_id = 0;
      this.sub_assembly_ids=[]
      this.stop_test = false;
      $("#test_table").html(this.test_table_html);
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
        const [device, command] = await this.get_equipment_and_command(entry);
        try{
            await this.equipment[device].write(command);
            let value = await this.equipment[device].read(this.serial_timeout);
            if(value.error){
                if(value.error.message ==='Timeout'){
                    console.log("timeout error at: "+command);
                    throw new Error('Timeout getting responce at command: '+command);
                }
            }
            if(value.data!="ok"){
                throw new Error("unknown-responce '"+value.data+"' at command: "+command);
            }
        }catch(error){
            return {error: error, command: command};
        }       
      }
      return {error: null, command: null};
    }

    /* Reads ID from DUT, if no ID assigned to device, should return 'null' */
    async get_device_id(entry){
      try{
        const [device, command] = await this.get_equipment_and_command(entry[0]);
        await this.equipment[device].write(command);
        let value = await this.equipment[device].read(this.serial_timeout);

        if(value.error){
            if(value.error.message ==='Timeout'){
                throw new Error("Timeout getting responce at command: "+command);
            }
        } 
        return {error: null, data: value.data};
      }catch(error){
        return {error: error, data: null};
      }
    }

    async set_dut_id(id, entry){
        try{
            const [device, command] = await this.get_equipment_and_command(entry[0]);
            await this.equipment[device].write(command);
            let value = await this.equipment[device].read(this.serial_timeout);
            if(value.data!="ok"){
                throw new Error('unknown-responce at command: '+command);
            }
            await this.equipment[device].write(String(id));
            value = await this.equipment[device].read(this.serial_timeout);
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
        }catch(error){
            this.stop_test = true;
            console.log(error);
            this.write_to_table("Identify", "Assigne or get ID from DUT", error,false);
            return;
        }
      }
      run_time = Math.trunc(performance.now()-run_time);
      this.write_identify_results("identify", first_test, this.dut_id, run_time);
      this.write_to_table("Identify", "Assigne or get ID from DUT", "",true);
    }

    async is_key_stage(stage, stage_config){
      if(stage === "equipment"){
        console.log("Encountered key stage Equipment");
        this.equipment = await this.set_serial_interfaces(this.serial, stage_config)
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
        if(await this.is_key_stage(stage_name, stage_config)){
            return;
        }
        if(!stage_config.description){
            stage_config.description = "Missing Description";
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
                const [device, command] = await this.get_equipment_and_command(stage_config['test'][0]);
                await this.equipment[device].write(command);
                value = await this.equipment[device].read(this.serial_timeout);
                if(value.error){
                    if(value.error.message ==='Timeout'){
                        throw new Error("Timeout getting responce at command: "+command);
                    }
                }
                let conf = stage_config['var'];
                if(conf['max']&&conf['min']){
                    if(Number(value.data)>=Number(conf['max'])||Number(value.data)<=conf['min']){
                        throw new Error("Test value out of range, expected max: "+conf['max']+"  min: "+conf['min']+"  but recived: "+value.data);
                    }
                }else if(conf['equal']){
                    if(Number(value.value)==conf['equals']){
                        throw new Error("Test value out of range, expected: "+conf['equal']+"  but recived: "+value.data);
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
            await this.write_results("Passed", stage_name, stage_config, Number(value.data), "",run_time);
            this.write_to_table(stage_name, stage_config.description, "",true);
        }catch(error){
            run_time = Math.trunc(performance.now()-run_time);
            await this.write_results("Failed", stage_name, stage_config, Number(value.data), error.message,run_time);
            this.write_to_table(stage_name, stage_config.description, error.message,false);
            return;
        }
    }

    async write_to_table(stage_name, description, error, result){
        if(result){
            this.test_table_html = this.test_table_html + 
            "<tr class='positive'><td>";
        }else{
            this.test_table_html = this.test_table_html + 
            "<tr class='negative'><td>"
        }
        this.test_table_html = 
            this.test_table_html + stage_name+
            "</td><td>"+description+
            "</td><td>"+error+
            "</td><td class='right aligned'>";
        
        if(result){
            this.test_table_html = this.test_table_html +
                "Passed</td></tr>";
        }else{
            this.test_table_html = this.test_table_html +
                "Failed</td></tr>";
        }
        $("#test_table").html(this.test_table_html);
    }

    async write_identify_results(stage_name, first_test, id, time){
        let results = {
            [stage_name]:{
                first_test: first_test,
                id: id,
                runtime: time
            }
        }
        this.test_report = Object.assign(this.test_report, results);
    }
    async write_results(test_result, stage_name, stage_config, value, e, time){
        
        let results = {
            [stage_name]:{
            result: test_result,
            description: stage_config.description,
            criteria: stage_config.var,
            val: value,
            error: e,
            runtime: time
            }
        };
        

        this.test_report = Object.assign(this.test_report, results);
    }
    
    async save_results(report){
      return new Promise((resolve)=>{
        let result = true;
        for (const key in report) {
            if (report.hasOwnProperty(key)) {
            if (report[key].result === "Failed") {
                result = false;
                console.log("A test failed during run");
                break;
            }
            }
        }
        console.log("Saving results to database...");
        console.log(this.test_report);
        var formdata = new FormData();
        formdata.append("device_id", this.dut_id);
        formdata.append("device_type", this.device_type);
        formdata.append("report", JSON.stringify(report));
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
                    $.uiAlert({
                        textHead: 'Test run succsesfully saved', // header
                        text: '', // Text
                        bgcolor: '#41B43C', // background-color
                        textcolor: '#fff', // color
                        position: 'bottom-right',// position . top And bottom ||  left / center / right
                        icon: 'checkmark box', // icon in semantic-UI
                        time: 3, // time
                        });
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
      console.log(this.test_config)
      for(const stage_name of Object.keys(this.test_config)){
        await this.run_stage(stage_name, this.test_config[stage_name]);
        if(this.stop_test){
            console.log("Test stoped");
            return;
        }
      }
      await this.save_results(this.test_report);
      /* setTimeout(async () => {
        await this.save_results(this.test_report);
      },500) */
    }

    async set_serial_interfaces(interfaces, configs){
        let temp ={};
        for(const [equipment, entries] of Object.entries(configs)){
            for(const [vendorId, serial] of Object.entries(interfaces)){
                if(vendorId === String(entries.vendorid)){
                    temp[equipment]=serial;
                }
            }
        }
        return temp;
    }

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