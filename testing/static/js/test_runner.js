class TestRunner{
    constructor(config, type, serial){
      console.log("Test instance created.");
      this.test_config=config;
      this.device_type = type;
      this.serial = serial;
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
        console.log("Identifying");
        $.ajax({
          url: 'api/get_new_id',
          type: 'POST',
          data: formdata,
          contentType: false,
          processData: false,
          success: function(id) {
              console.log(id);
              resolve(id);
          }
        });
        console.log("Done Identifying");
      });
    }

    /* Runs a sequens of commands expecting a 'ok' responce*/
    async run_stage_setup(commands){
      for (const command of commands) {
        try{
            await this.serial.write(command);
            let value = await this.serial.read(this.serial_timeout);
            console.log(value);
            if(value.error){
                if(value.error.message ==='Timeout'){
                    console.log("timeout error at: "+command);
                    throw new Error('Timeout getting responce at command: '+command);
                }
            }
            if(value.data!="ok"){
                throw new Error('unknown-responce at command: '+command);
            }
        }catch(error){
          return {error: error, command: command};
        }       
      }
      return {error: null, command: null};
    }

    async serial_to_number(data){
        console.log(typeof data);
      return data.reduce((acc, byte) => (acc << 8) | byte, 0);
    }

    /* Reads ID from DUT, if no ID assigned to device, should return 'null' */
    async get_device_id(command){
      try{
        await this.serial.write(command[0]);
        let value = await this.serial.read(this.serial_timeout);
        console.log(value);

        if(value.error){
            console.log("get device id error");
            if(value.error.message ==='Timeout'){
                console.log("timeout error at: "+command);
                throw new Error("Timeout getting responce");
            }
        } 
        return {error: null, data: value.data};
      }catch(error){
        return {error: error, data: null};
      }
    }

    async set_dut_id(id, command){
        try{
            console.log(command[0])
            await this.serial.write(command[0]);
            let value = await this.serial.read(this.serial_timeout);
            console.log("command responce: "+value.data)
            if(value.data!="ok"){
                console.log(value.data);
                throw new Error('unknown-responce at command: '+command);
            }
            await this.delay(1000);
            console.log("id: "+id);
            console.log("id as string: "+String(id));
            await this.serial.write(String(id));
            value = await this.serial.read(this.serial_timeout);
            console.log(value);
            if(value.error){
                if(value.error.message ==='Timeout'){
                    console.log("timeout error at: "+command);
                    throw new Error("Timeout getting responce");
                }
            }
            if(value.data!="ok"){
                console.log(value.data);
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
      for (const [device, entries] of Object.entries(config)) {
        try{
            if(entries['setup']){ // Run setup commands
                let res = await this.run_stage_setup(entries['setup']);
                if(res.error){
                    throw new Error(res.error);
                }
            }        
            var id = await this.get_device_id(entries['get']);
            if(id.error){
                throw new Error(id.error);
            }
            if(device === "dut"){
                console.log("dut found");
                if(id.data==="null"){
                    let new_id = await this.get_new_id();
                    console.log("needs new ID = "+new_id);
                    let res = await this.set_dut_id(new_id, entries['set']);
                    this.dut_id=new_id;
                    if(res.error){
                        throw new Error(res.error);
                    }
                }else{
                    console.log("has id: "+id.data);
                    this.dut_id = Number(id.data);
                }
            }else{
                this.sub_assembly_ids.push(id.data);
            }
        }catch(error){
            this.stop_test = true;
            console.log(error);
            this.test_table_html = this.test_table_html + "<tr class='negative'><td>Identify    </td><td> Assigne or get ID from DUT </td><td class='right aligned'>"+error+" </td></tr>";
            $("#test_table").html(this.test_table_html);
            return;
        }
      } 
      this.test_table_html = this.test_table_html + "<tr class='positive'><td>Identify    </td><td> Assigne or get ID from DUT </td><td class='right aligned'> Ok </td></tr>";
      $("#test_table").html(this.test_table_html);
    }

    async is_key_stage(stage, stage_config){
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
      if(await this.is_key_stage(stage_name, stage_config)){
        return;
      }
      console.log("Running test: "+stage_name);
      await this.write_results("Passed", stage_name, stage_config, 10, "",5);
            
      this.test_table_html = this.test_table_html + "<tr class='positive'><td>"+stage_name+"</td><td>"+stage_config.description+" </td><td class='right aligned'>"+"Passed"+" </td></tr>";
      $("#test_table").html(this.test_table_html);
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
      console.log(this.test_report);
    }
    
    async save_results(results){
      console.log("Saving results to database...");
      var formdata = new FormData();
      formdata.append("device_id", this.dut_id);
      formdata.append("device_type", this.device_type);
      formdata.append("results", JSON.stringify(results));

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
            }
        }
      });
    }

    async run_tests(){
      /*
        * Initial call to start runner.
        * 1. Reads config
        * 2. Starts each test stage
      */ 

      for(const stage_name of Object.keys(this.test_config)){
        await this.run_stage(stage_name, this.test_config[stage_name]);
        if(this.stop_test){
            return false;
        }
      }

      setTimeout(async () => {
        await this.save_results(this.test_report);
      },500)
    }

    async delay(milliseconds) {
        return new Promise((resolve) => {
          setTimeout(resolve, milliseconds);
        });
    }
  };
  export default TestRunner;