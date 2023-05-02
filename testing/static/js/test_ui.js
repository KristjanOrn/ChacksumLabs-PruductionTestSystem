$(document).ready(function(){

    $("#submit_device_test").on('click', function(){
        console.log("Device submit button pressed!");

        /* const filters = [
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
          });  */

        $("#submit_device_test").attr("disabled", "disabled");

        var formdata = new FormData();
        formdata.append("device_id", $("[name='device_id']").val());
        formdata.append("pcb_id", $("[name='device_pcb_id']").val());
        formdata.append("results", $("[name='device_results']").val());
        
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
                    $("#submit_device_test").attr("disabled", null);
                    location.reload();
                }
            }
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
    
      var dut_id = $("[name='dut_id']").val();
      var test_config_id = $("[name='device_select'").val();;
      
      if(test_config_id!=0 && dut_id!=''){
        $("#run_test").attr("disabled", "disabled");
        const test_config = await get_config(test_config_id);
        console.log(test_config);
        const tester = new TestRunner(test_config, dut_id);
        tester.run_tests(test_config, dut_id);
        $("#run_test").attr("disabled", null);
      }
    });



    $('.ui.dropdown').dropdown();



  class TestRunner{
      

    constructor(config, dut_id){
      console.log("Test test instance created.");

    };

    async load_config(config){
      /*
      * Reads configeration
      * verifyes configeration
      * formats configeration for test runner
      */
      var error_in_config = false;
      var test_table_html = "";
              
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

    is_key_stage(stage){
      if(stage === "equipment"){
        console.log("Encountered key stage equipment");
        return true;
      }
      if(stage === "stages"){
        console.log("Encountered key stage Stages");
        return true;
      }
      if(stage === "setup"){
        console.log("Encountered key stage Setup");
        return true;
      }
      if(stage === "print-label"){
        console.log("Encountered key stage Print label");
        return true;
      }
      return false;
    }

    run_stage(stage, stage_config){
      if(this.is_key_stage(stage)){
        return;
      }
      this.test_table_html = this.test_table_html + "<tr class='positive'><td>"+stage_config.stage+"</td><td>"+stage_config.description+" </td><td class='right aligned'>"+"Passed"+" </td></tr>";
      $("#test_table").html(this.test_table_html);
    }

    async run_tests(test_config, dut_id){
      /*
        * Initial call to start runner.
        * 1. Reads config
        * 2. Starts 
      */ 
      //const config = await this.load_config(test_config);
      Object.keys(test_config).forEach((stage) => {
        this.run_stage(stage, test_config[stage]);
      });
      return(true);
    };   
  };
  
});