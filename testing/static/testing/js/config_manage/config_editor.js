class config_editor{


    constructor(text_area){
        this.editor = CodeMirror.fromTextArea(text_area, {
            mode: 'yaml',      // Use 'yaml' for YAML mode
            lineNumbers: true, // Optionally, enable line numbers
            theme: 'dracula',  // Optionally, set the CodeMirror theme
            // More configuration options can be added as needed
            });
            this.editor.setSize("100%","100%");
            this.last_saved_config = "";
    }
    /**
     * Get config from database and update text editor with data
     */
    async load_config(config_id){
        let config = await this.fetch_config_from_id(config_id);
        console.log(config);

        this.editor.setValue(config);
    }

    async fetch_config_from_id(config_id){
        return new Promise((resolve)=>{
            $.ajax({
                dataType: "text",
                url: "/testing/api/get_config_by_id/" + config_id,
                success: function(data) {     
                    resolve(data);
                }
            });
        });
    }

    async save_config(){

    }

    async release_config(){

    }

    async lock_editor(){
        // Returns status of opporation for error handling
    }

    async unlock_editor(){
        // Returns status of opporation for error handling
    }

    async clear_editor(){
        this.editor.setValue("");
    }

    async is_config_edited(){
        // Returns true if the text in the config does not match 
        //the latest entry in the database
        return false;
    }
}

export default config_editor;