$(document).ready(function(){

    $("#connect_button").on('click', function(){
        /* console.log("Connect button pressed!");
        const filters = [
          { vendorId: 0x2341 }
        ];
        navigator.usb
          .requestDevice({ filters })
          .then((usbDevice) => {
            console.log(`Product name: ${usbDevice.productName}`);
          })
          .catch((e) => {
            console.error(`There is no device. ${e}`);
          });

        navigator.usb.getDevices().then((devices) => {
            console.log(`Total devices: ${devices.length}`);
            devices.forEach((device) => {
              console.log(
                `Product name: ${device.productName}, serial number ${device.serialNumber}`
              );
            });
          });         
         */
          const usbVendorId = 0x2341;
          navigator.serial
            .requestPort({ filters: [{ usbVendorId }] })
            .then((port) => {
              // Connect to `port` or add it to the list of available ports.
            })
            .catch((e) => {
              // The user didn't select a port.
            });
        
    });

    async function get_config(test_config_id){
      return new Promise((resolve, reject)=>{
        $.ajax({
            dataType: "json",
            url: "api/config/" + test_config_id,
            success: function(data) {
              resolve(data);
            }
        });
      });
      
    }
 
    $("#run_test").on('click', async function(){
      
      console.log("Run button pressed");
      var device_type = $("[name='device_select']").val();
      console.log(device_type);
      //var dut_id = $("[name='dut_id']").val();
      var test_config_id = $("[name='device_select'").val();;

      if(test_config_id!=0){
        $("#run_test").attr("disabled", "disabled");
        const test_config = await get_config(test_config_id);
        console.log(test_config);
        const tester = new TestRunner(test_config, device_type);
        tester.run_tests();
        $("#run_test").attr("disabled", null);
        delete tester;
        //$("[name='dut_id']").val('');
      }
    });

    $('.ui.dropdown').dropdown();

  class TestRunner{

    test_report = {};
    test_table_html = "";
    dut_id = 0;
    device_type = 0;
    test_config = "";


    constructor(config, type){
      console.log("Test instance created.");
      this.test_config=config;
      this.device_type = type;
      $("#test_table").html(this.test_table_html);
    };

    // Not currently implimented/ used
    async load_config(config){
      /*
      * Reads configeration
      * verifyes configeration
      * formats configeration for test runner
      */
      var error_in_config = false;
      
              
      if(true){
        console.log(config);
        error_in_config = true;
        throw new Error("Error in Test Config - Could not fined requiered entry 'stages' in config file");
      }
    
      if(!error_in_config){
        console.log("Config sucksesfully loaded")
        resolve(config);
      }
    };

    async get_devce_id(){
      return new Promise((resolve, reject)=>{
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

    async identify(config){
      // check if device has ID
      // get ID from back end with ajax request
      // if no ID get sub assembly IDs from device under test.
      this.dut_id = await this.get_devce_id();
    }

    async is_key_stage(stage, stage_config){
      if(stage === "equipment"){
        console.log("Encountered key stage equipment");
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
      if(stage === "print-label"){
        console.log("Encountered key stage Print label");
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
                bgcolor: '#19c3aa', // background-color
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
      //const config = await this.load_config(test_config);
      Object.keys(this.test_config).forEach(async (stage_name) => {
        await this.run_stage(stage_name, this.test_config[stage_name]);
      });
      setTimeout(async () => {
        await this.save_results(this.test_report);
      },500)

    }

  };
});