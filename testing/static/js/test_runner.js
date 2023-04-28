function load_config(config){
/*
 * Reads configeration
 * verifyes configeration
 * formats configeration for test runner
*/
    var error_in_config = false;

    return new Promise((resolve, reject)=>{
        
        if(!config.hasOwn('stages')){
            error_in_config = true;
            e = "Error in Test Config - Could not fined requiered entry 'stages' in config file";
        }

        if(!error_in_config){
            console.log("Config sucksesfully loaded")
            resolve(config);
        }else{
            reject(e);
        }
    });
};

class TestRunner{
    

    constructor(config, dut_id){
        console.log("Test test instance created.");

    };

    async run_tests(test_config, dut_id){
        /*
         * Initial call to start runner.
         * 1. Reads config
         * 2. Starts 
        */ 
        const config = await load_config(test_config);
       
        for( var i = 0; i<config.stages.lenght();i++){
            console.log(config.stages[i]);
        }
        return(true);
    };
};

