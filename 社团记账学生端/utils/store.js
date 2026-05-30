// 数据存储层 - 使用 uniCloud 云对象代替 localStorage
// 保持与原有 API 兼容，计算属性仍可同步读取缓存

let _cache = {
	users: [],
	clubs: [],
	transactions: [],
	requests: [],
	logs: [],
	messages: []
};

let _studentCo = null;

function getStudentCo() {
	if (!_studentCo) {
		_studentCo = uniCloud.importObject('student-co');
	}
	return _studentCo;
}

const DB = {
	// 同步读取缓存（兼容现有计算属性）
	users() { return _cache.users; },
	clubs() { return _cache.clubs; },
	members() { return _cache.members || []; },
	txs() { return _cache.transactions; },
	requests() { return _cache.requests || []; },
	logs() { return _cache.logs; },
	msgs() { return _cache.messages; },

	// 从云端加载全部数据到缓存
	async loadAll(studentId) {
		const co = getStudentCo();
		const res = await co.getAllData(studentId);
		if (res.errCode === 0 && res.data) {
			_cache = res.data;
		}
		return res;
	},

	// 内部：更新缓存（云操作成功后调用）
	_setCache(data) {
		_cache = data;
	}
};

// 校方验证码：懒加载，首次访问时从云端获取
let _schoolCode = '';
let _schoolCodePromise = null;

function getSchoolCode() {
	if (!_schoolCodePromise) {
		_schoolCodePromise = getStudentCo().getConfig('schoolCode').then(res => {
			if (res.errCode === 0 && res.data && res.data.value) {
				_schoolCode = res.data.value;
			}
			return _schoolCode;
		}).catch(() => _schoolCode);
	}
	return _schoolCodePromise;
}

export default {
	DB,
	getStudentCo,
	get SCHOOL_CODE() { return _schoolCode; },
	getSchoolCode
};
