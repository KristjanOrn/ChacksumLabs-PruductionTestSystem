/**
 * JSON interface
 */

var json_responce_from_dut = {
    /** Every message/command sent to the device must responde with message
     *  containing atleaset the 'status' and 'ack' key-value pairs. 
     * 
     *  For commands that return a value to the test runner aditionaly contain
     *  the 'result' and 'unit' key-value pairs.
     * 
     *  A debug message can optionaly be attached to any responce
     */
    'status': 'ok', // or error message,
	'ack': 'get_device_current',// acknowledgement with name of received command,
	'result': 50,// return value from dut, should be an int number
	'unit': 'mA',//Unit of returned value,
	'debug': 'Expected x but got y, is the cable connected?' // optional debug message send from the device
};

var json_command_to_dut = {
    /** Only requierment for the device commands is 
     *  that it comtains a single command string with 
     *  the key 'command'. This is for message acknowledgement.
     *  Other key-value pairs are up to the user to define. 
     */
    'command': 'get_device_current', // command string
    'user defined param 1': 'what ever the device needs',
    'user defined param 2': 30,
    '...': '...'
}

/**
 * Example JSON messages
 */
// command to device
{
    'command':'get_unique_id'
}

// Responce from device
{
    'status':'ok',
    'ack':'get_unique_id',
    'result': 23432543645634534,
    'unit':'id'
    'debig':'some message from device if debug is enabled'
}

/**
 * Shell inter face 
 */
command = "command_name-optional_parameter"
responce = "acknowlagemetn-return_value"


/**
 * Example shell messages
 */

command = "set_id-100002"
respoce = "ok-100"