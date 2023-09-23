import config_editor from './config_editor.js'

class config_manager{


    constructor(conf_editor, json_editor){
        this.config_editor = conf_editor;
        this.json_editor = json_editor;
        this.last_saved_config = "";
        this.last_saved_json_commands = "";
        this.current_changelog="";
        this.json_not_configured_message ="Json commands are not enabled in the test config. \nSet the dut format to 'json' to use json";

    }

    /**
     * Get config from database and update text editor with data
     */
    async load_config(config_id){
        let config = await this.fetch_config_from_id(config_id);
        this.last_saved_config = config['config'];
        this.last_saved_json_commands = config['json_commands'];
        await this.config_editor.set_editor(config['config']);
        await this.json_editor.set_editor(config['json_commands'])
        this.current_changelog = config['changelog'];
    }

    async is_json_command_enabled(){
        try{
            let conf = await this.config_editor.get_yaml_from_editor();
            if(conf['equipment']['dut']['format'] === 'json'){
                return true;
            }else{
                return false;
            }
        }catch(error){
            return false;
        }
    }

    async lock_editor(editor){
        editor.lock_editor();
    }

    async unlock_editor(editor){
        editor.unlock_editor();
    }

    async clear_editors(){
        this.config_editor.clear_editor();
        this.json_editor.clear_editor();
        this.last_saved_config = "";
        this.last_saved_json_commands = "";
    }

    async get_config_history(device_type){
        return new Promise((resolve)=>{
            $.ajax({
                dataType: "json",
                url: "/testing/api/get_config_history/"+device_type,
                success: function(data) {   
                    resolve(data);
                }
            });
        });
    }

    async fetch_config_from_id(config_id){
        return new Promise((resolve)=>{
            $.ajax({
                dataType: "json",
                url: "/testing/api/get_config_by_id/" + config_id,
                success: function(data) {     
                    resolve(data);
                }
            });
        });
    }

    async get_changelog_from_id(config_id){
        let config = await this.fetch_config_from_id(config_id);
        return config['changelog'];
    }

    async save_config(config_id, name, changelog){
        return new Promise(async (resolve,reject)=>{
            var formdata = new FormData();
            formdata.append("config", await this.config_editor.get_text_from_editor());
            formdata.append("json_commands", await this.json_editor.get_text_from_editor());    
            formdata.append("id", config_id);
            formdata.append("name", name);
            formdata.append("changelog", changelog);
            $.ajax({
                url: 'api/save_test_config',
                type: 'POST',
                data: formdata,
                headers: {
                    'X-CSRFToken': csrfToken
                },
                contentType: false,
                cache: false,
                processData: false,
                success: async (responce) => {
                    responce = JSON.parse(responce);
                    if (responce['status'] === "ok") {
                        this.last_saved_config = await this.config_editor.get_text_from_editor();
                        this.last_saved_json_commands= await this.json_editor.get_text_from_editor();
                        resolve(responce['id']);
                    }
                }
            });
        });
    }

    async save_new_config(name, changelog, device_type){
        return new Promise((resolve)=>{
            var formdata = new FormData();
            formdata.append("name", name);
            formdata.append("changelog", changelog);
            formdata.append("device_type", device_type)
            $.ajax({
                url: 'api/save_new_test_config',
                type: 'POST',
                data: formdata,
                headers: {
                    'X-CSRFToken': csrfToken
                },
                contentType: false,
                cache: false,
                processData: false,
                success:(responce) => {
                    responce = JSON.parse(responce);
                    if (responce['status'] === "ok") {
                        this.last_saved_config = this.config_editor.get_text_from_editor();
                        resolve(responce['id']);
                    }
                }
            });
        });
    }

    async is_conf_released(config_id){
        return new Promise((resolve, reject)=>{
            $.ajax({
                dataType: "text",
                url: "/testing/api/is_conf_released/" + config_id,
                success: function(data) {    
                    if(data==="yes"){
                        console.log("Selected config is released");
                        resolve(true);
                    }else if(data==="no"){
                        resolve(false)
                    }else{
                        reject(data)
                    }
                }
            });
        });
    }

    async release_config(config_id, changelog){
        return new Promise((resolve)=>{
            var formdata = new FormData();
            formdata.append("id", config_id);
            formdata.append("changelog", changelog);
            $.ajax({
                url: 'api/release_config',
                type: 'POST',
                data: formdata,
                headers: {
                    'X-CSRFToken': csrfToken
                },
                contentType: false,
                cache: false,
                processData: false,
                success: async function(d) {
                    if (d == "ok") {
                        resolve(true);
                    }
                }
            });
        });
    }

    async get_selected_changelog(){
        return this.current_changelog;
    }

    async is_config_edited(){
        // Returns true if the text in the config does not match 
        // the latest entry in the database
        let editor_config = await this.config_editor.get_text_from_editor();
        let editor_commands = await this.json_editor.get_text_from_editor();
        /* console.log("config editor: "+editor_config.replace(/\r\n/g, "\n").length);
        console.log("last saved config: "+this.last_saved_config.replace(/\r\n/g, "\n").length);
        console.log("command editor: "+editor_commands.length);
        console.log("last saved commands: "+this.last_saved_json_commands.length); */
        if(editor_config.replace(/\r\n/g, "\n")!==this.last_saved_config.replace(/\r\n/g, "\n")
            ||editor_commands.replace(/\r\n/g, "\n")!==this.last_saved_json_commands.replace(/\r\n/g, "\n")){
            return true;
        }
        return false;
    }
}

export default config_manager;