class config_editor{


    constructor(text_area){
        this.editor = CodeMirror.fromTextArea(text_area, {
            mode: 'yaml',      // Use 'yaml' for YAML mode
            lineNumbers: true, // Optionally, enable line numbers
            theme: 'dracula',  // Optionally, set the CodeMirror theme
            readOnly: true,
            // More configuration options can be added as needed
            });
        this.editor.setSize("100%","100%");
        this.last_saved_config = "";
        this.active_config;
        this.selected_config=0;
        this.current_changelog="";
    }
    /**
     * Get config from database and update text editor with data
     */
    async load_config(config_id){
        let config = await this.fetch_config_from_id(config_id);
        this.last_saved_config = config['config'];
        this.editor.setValue(config['config']);
        this.current_changelog = config['changelog'];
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
        return new Promise((resolve,reject)=>{
            var formdata = new FormData();
            formdata.append("config", this.editor.getValue());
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
                success: (responce) => {
                    responce = JSON.parse(responce);
                    if (responce['status'] === "ok") {
                        this.last_saved_config = this.editor.getValue();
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
                        this.last_saved_config = this.editor.getValue();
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

    async lock_editor(){
        this.editor.setOption('readOnly', true);
    }

    async unlock_editor(){
        this.editor.setOption('readOnly', false);
    }

    async clear_editor(){
        this.editor.setValue("");
        this.last_saved_config = "";
    }

    /** Returns a javascript object from the yml in the text editor */
    async get_config_from_editor(){
        return YAML.parse(this.editor.getValue());
    }

    async get_selected_changelog(){
        return this.current_changelog;
    }

    async is_config_edited(){
        // Returns true if the text in the config does not match 
        // the latest entry in the database
        //console.log("in editor: " + this.editor.getValue().replace(/\r\n/g, "\n").length);
        //console.log("last saved: "+this.last_saved_config.replace(/\r\n/g, "\n").length);
        if(this.editor.getValue().replace(/\r\n/g, "\n")!==this.last_saved_config.replace(/\r\n/g, "\n")){
            return true;
        }
        return false;
    }
}

export default config_editor;